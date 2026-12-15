import { CUSTOM_ELEMENTS_SCHEMA, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { AccountAddOn, AccountOpenAddOnCheckout, AccountSubscription, AddOnQuote } from '@core/account/account-subscription.models';
import { AccountSubscriptionService } from '@core/account/account-subscription.service';
import { AccountPaymentOption, AccountPaymentOptionsService } from '@core/account/account-payment-options.service';
import { checkoutProviderName, otherCheckoutOption } from '@core/account/checkout-provider';
import { AccountSessionStore } from '@core/auth/account-session.store';
import { apiErrorCode } from '@core/http/api-error';
import { nextPollDelayMs } from '@core/http/polling';
import { MODULE_LABELS, moduleLabel } from '@core/plans/module-labels';
import { TranslationStore } from '@core/i18n/translation.store';
import { ActionCooldown } from '@core/http/action-cooldown';
import { formatClock } from '@core/http/throttling';
import { throttleNotice } from '@account/shared/account-throttle';
import { ConfirmDialogComponent } from '@account/shared/confirm-dialog.component';
import { PaymentProviderPickerComponent } from '@account/shared/payment-provider-picker.component';

/** Lo que pasó con el pago al volver del proveedor. */
type CheckoutOutcome = 'none' | 'paid' | 'done' | 'cancelled';

/** La intención en curso, para poder seguirla al volver del proveedor. */
const INTENT_KEY = 'tv-account-addon-intent';
/**
 * Cuántas veces se pregunta por el desenlace antes de decir que está tardando. Con el backoff (1.5s → 15s)
 * esto cubre unos 4 minutos, que es lo que puede tardar la reconciliación cuando el webhook del proveedor
 * no llega: menos que eso anunciaba demora sobre una compra que estaba a punto de confirmarse.
 */
const MAX_POLLS = 20;
/** Tope de interfaz de la cantidad (el mismo que los asientos). */
const MAX_QUANTITY = 500;
/** Nombres de las funciones (no módulos) que un add-on puede exigir. */
const FEATURE_LABELS: Record<string, { es: string; en: string }> = {
  'communication.recording_enabled': { es: 'Grabación de llamadas', en: 'Call recording' },
  'access.client_portal': { es: 'Portal del cliente', en: 'Client portal' },
  'access.crm_mobile': { es: 'App móvil del CRM', en: 'CRM mobile app' },
  'access.client_mobile': { es: 'App móvil del cliente', en: 'Client mobile app' },
};

@Component({
  selector: 'app-account-addons',
  imports: [ConfirmDialogComponent, PaymentProviderPickerComponent],
  templateUrl: './account-addons.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class AccountAddOnsComponent {
  private readonly api = inject(AccountSubscriptionService);
  private readonly i18n = inject(TranslationStore);
  private readonly session = inject(AccountSessionStore);

  readonly t = this.i18n.t;
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly subscription = signal<AccountSubscription | null>(null);
  readonly buyingCode = signal<string | null>(null);
  readonly buyError = signal<string | null>(null);
  /** Un 429 bloquea el botón con la espera real del backend en vez de contarse como fallo. */
  protected readonly cooldown = new ActionCooldown();
  readonly waiting = this.cooldown.active;
  readonly waitLabel = computed(() => `${this.t().accWaitPrefix} ${formatClock(this.cooldown.secondsLeft())}`);

  readonly outcome = signal<CheckoutOutcome>('none');
  /** Intent del last checkout abierto: lo seteamos al redirigir, lo leemos al volver, y queda para cancelar
   * si el usuario abandonó la pasarela y vuelve con `?checkout=cancelled` o reintenta otra compra. Es el
   * fallback para cuando el snapshot del backend aún no trae el array (o lo trae vacío por un desalineo). */
  readonly pendingIntentId = signal<string | null>(null);
  /** Compra recién pagada: sigue abierta en el backend hasta confirmarse y no se ofrece pagarla otra vez. */
  private readonly paidIntentId = signal<string | null>(null);
  /** Qué intent está siendo cancelado: con varias tarjetas en pantalla no basta un booleano global. */
  readonly cancellingId = signal<string | null>(null);
  readonly cancelNotice = signal<{ kind: 'ok' | 'already' | 'error' } | null>(null);

  readonly included = computed(() => this.group('Included'));
  readonly active = computed(() => this.group('Active'));
  readonly paused = computed(() => this.group('Paused'));
  readonly available = computed(() => this.group('Available'));
  readonly blocked = computed(() => this.group('Blocked'));
  readonly isEmpty = computed(() => (this.subscription()?.addOns.length ?? 0) === 0);

  /**
   * Decisión UX: pintamos UNA tarjeta por intent abierto. Add-ons permite varios en paralelo (uno por
   * `addOnCode`): si colapsásemos a la primera, el usuario no vería ni podría cerrar las otras compras
   * abandonadas. El snapshot del backend es la fuente de verdad; el `pendingIntentId` del sessionStorage
   * solo entra en juego si el snapshot aún no trae el campo (compat con un backend viejo) o lo manda vacío
   * tras el error `AddOn.CheckoutInProgress` del flow de compra.
   */
  readonly openCheckouts = computed<AccountOpenAddOnCheckout[]>(() => {
    const fromSnapshot = this.subscription()?.openAddOnCheckouts?.filter(
      checkout => checkout.intentId !== this.paidIntentId(),
    );
    if (fromSnapshot && fromSnapshot.length > 0) {
      return fromSnapshot;
    }
    const legacy = this.pendingIntentId();
    return legacy
      ? [
          // Fallback: el intent del sessionStorage no sabemos su addOnCode ni URL, pero sí basta para
          // dibujar un card con botón Cancel. Resume se oculta cuando no hay URL.
          {
            intentId: legacy,
            addOnCode: '',
            addOnDisplayName: '',
            quantity: 0,
            totalCents: 0,
            currency: '',
            checkoutUrl: '',
            expiresAtUtc: '',
          },
        ]
      : [];
  });

  constructor() {
    const returned = inject(ActivatedRoute).snapshot.queryParamMap.get('checkout');
    const intentId = this.takeStoredIntent();
    this.outcome.set(returned === 'success' ? 'paid' : returned === 'cancelled' ? 'cancelled' : 'none');
    // Al volver con checkout cancelado, el intent sigue Pending en el backend: ofrecer cerrarlo.
    if (returned === 'cancelled' && intentId) {
      this.pendingIntentId.set(intentId);
    }
    if (returned === 'success') {
      this.paidIntentId.set(intentId);
    }
    this.load();
    if (returned === 'success') {
      this.followPayment(intentId);
    }
  }

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.api.get().subscribe({
      next: data => {
        this.subscription.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  /** Cantidad elegida por add-on; solo cuenta donde el backend deja acumular (`canStack`). */
  readonly quantities = signal<Record<string, number>>({});
  /** Cotización del servidor de la compra que está por confirmarse. */
  readonly quote = signal<AddOnQuote | null>(null);
  readonly quoteAmount = computed(() => {
    const quote = this.quote();
    return quote ? this.money(quote.netTotalCents, quote.currency) : null;
  });

  quantityOf(addOn: AccountAddOn): number {
    return addOn.canStack ? (this.quantities()[addOn.code] ?? 1) : 1;
  }

  /** Entero entre 1 y el tope; lo que no es número cuenta como 1. */
  setQuantity(addOn: AccountAddOn, value: number | string): void {
    if (!addOn.canStack) return;
    const next = Math.max(1, Math.min(MAX_QUANTITY, Math.floor(Number(value) || 1)));
    this.quantities.update(map => ({ ...map, [addOn.code]: next }));
  }

  /** Add-on pendiente de confirmar provider en el picker — null cuando el picker está cerrado. */
  readonly pendingAddOn = signal<AccountAddOn | null>(null);
  readonly pickerOpen = computed(() => this.pendingAddOn() !== null);

  /** Click en "Add to my plan" / "Add another". Abre el picker; la compra real la dispara `onProviderPicked`. */
  buy(addOn: AccountAddOn): void {
    const email = this.session.me()?.email;
    const purchasable = addOn.eligibility === 'Available' || (addOn.eligibility === 'Active' && addOn.canStack);
    if (!purchasable || !email) {
      return;
    }
    this.buyError.set(null);
    this.pendingAddOn.set(addOn);
    // Cotización previa: el picker muestra lo que se cobra hoy por la cantidad elegida.
    this.quote.set(null);
    this.api.addOnQuote(addOn.code, this.quantityOf(addOn)).subscribe({
      next: quote => this.quote.set(quote),
      error: () => this.quote.set(null),
    });
  }

  onProviderPickerDismissed(): void {
    this.pendingAddOn.set(null);
  }

  /** Confirmación del picker: ejecuta el checkout con el provider+method elegidos. */
  onProviderPicked(option: AccountPaymentOption): void {
    const addOn = this.pendingAddOn();
    const email = this.session.me()?.email;
    if (!addOn || !email) {
      this.pendingAddOn.set(null);
      return;
    }
    this.pendingAddOn.set(null);
    this.buyingCode.set(addOn.code);
    const back = `${window.location.origin}/account/add-ons`;
    this.api
      .startAddOnCheckout({
        addOnCode: addOn.code,
        quantity: this.quantityOf(addOn),
        autoRenew: true,
        successUrl: `${back}?checkout=success`,
        cancelUrl: `${back}?checkout=cancelled`,
        provider: option.provider,
        method: option.method,
      })
      .subscribe({
        next: checkout => {
          this.storeIntent(checkout.addOnPurchaseIntentId);
          window.location.assign(checkout.checkoutUrl);
        },
        error: err => {
          this.buyingCode.set(null);
          this.buyError.set(this.messageFor(err));
          // Si el backend rechaza por intent abierto, el que tenemos en storage sirve para cancelar.
          if (apiErrorCode(err) === 'AddOn.CheckoutInProgress') {
            const stored = this.takeStoredIntent();
            if (stored) {
              this.pendingIntentId.set(stored);
            }
          }
          this.load();
        },
      });
  }

  /** Intent que el usuario está por confirmar cancelar. */
  readonly cancelConfirmIntentId = signal<string | null>(null);

  openCancelConfirm(intentId: string): void {
    if (!intentId || this.cancellingId() !== null) return;
    this.cancelConfirmIntentId.set(intentId);
  }

  dismissCancelConfirm(): void {
    this.cancelConfirmIntentId.set(null);
  }

  /** Cierra el intent pending del snapshot (o el del storage, cuando el snapshot aún no lo trae). */
  cancelPending(): void {
    const intentId = this.cancelConfirmIntentId();
    this.cancelConfirmIntentId.set(null);
    if (!intentId || this.cancellingId() !== null) {
      return;
    }
    this.cancellingId.set(intentId);
    this.cancelNotice.set(null);
    this.api.cancelPendingAddOnCheckout(intentId).subscribe({
      next: response => {
        this.cancellingId.set(null);
        this.cancelNotice.set({ kind: response.alreadyCancelled ? 'already' : 'ok' });
        if (this.pendingIntentId() === intentId) {
          this.pendingIntentId.set(null);
        }
        this.load();
      },
      error: () => {
        this.cancellingId.set(null);
        this.cancelNotice.set({ kind: 'error' });
      },
    });
  }

  /** Métodos habilitados, para ofrecer el otro sobre una compra abierta. */
  private readonly paymentOptions = toSignal(
    inject(AccountPaymentOptionsService)
      .getEnabled()
      .pipe(catchError(() => of([] as AccountPaymentOption[]))),
    { initialValue: [] as AccountPaymentOption[] },
  );

  /** Con qué se empezó la compra; vacío si no se sabe. */
  providerNameOf(checkout: AccountOpenAddOnCheckout): string {
    return checkoutProviderName(checkout.checkoutProvider, this.t().accCheckoutProviderCard, this.paymentOptions());
  }

  /** El otro método; un cambio de tamaño se reabre desde el CRM, aquí solo se cancela o se retoma. */
  otherOptionFor(checkout: AccountOpenAddOnCheckout): AccountPaymentOption | null {
    if (checkout.upgradesTenantAddOnId || !checkout.addOnCode) return null;
    return otherCheckoutOption(checkout.checkoutProvider, this.paymentOptions());
  }

  otherProviderNameFor(checkout: AccountOpenAddOnCheckout): string {
    return checkoutProviderName(this.otherOptionFor(checkout)?.provider, this.t().accCheckoutProviderCard, this.paymentOptions());
  }

  /** La misma compra con el otro método: el backend cierra la abierta y abre la nueva. */
  payWithOtherProvider(checkout: AccountOpenAddOnCheckout): void {
    const option = this.otherOptionFor(checkout);
    if (!option || this.buyingCode() !== null || this.cancellingId() !== null) return;
    this.buyingCode.set(checkout.addOnCode);
    const back = `${window.location.origin}/account/add-ons`;
    this.api
      .startAddOnCheckout({
        addOnCode: checkout.addOnCode,
        quantity: checkout.quantity || 1,
        autoRenew: true,
        successUrl: `${back}?checkout=success`,
        cancelUrl: `${back}?checkout=cancelled`,
        provider: option.provider,
        method: option.method,
      })
      .subscribe({
        next: started => {
          this.storeIntent(started.addOnPurchaseIntentId);
          window.location.assign(started.checkoutUrl);
        },
        error: err => {
          this.buyingCode.set(null);
          this.buyError.set(this.messageFor(err));
          this.load();
        },
      });
  }

  /** Pasa al proveedor para terminar de pagar un intent todavía abierto. */
  resumeCheckout(checkout: AccountOpenAddOnCheckout): void {
    if (!checkout.checkoutUrl) {
      return;
    }
    this.storeIntent(checkout.intentId);
    window.location.assign(checkout.checkoutUrl);
  }

  /**
   * El nombre que se MUESTRA. Sale del mismo diccionario que la pantalla de Plan (`MODULE_LABELS`,
   * con es/en) y no de `addOn.name`, que vive en la base y solo existe en español — por eso el mismo
   * módulo aparecía como "Correo" aquí y como "Integrated email" allá.
   *
   * `addOn.name` queda como respaldo para un add-on que no aporte módulos (p. ej. uno de solo cupos).
   */
  displayName(addOn: AccountAddOn): string {
    const label = this.apiLabel(addOn);
    if (label?.name) return label.name;
    const [module] = addOn.modules ?? [];
    return module ? moduleLabel(module, this.i18n.lang()) : addOn.name;
  }

  /** Descripción en el idioma activo, solo si la API la manda. */
  description(addOn: AccountAddOn): string {
    return this.apiLabel(addOn)?.description ?? '';
  }

  /** Textos en/es que manda la API (F10); null con un backend anterior. */
  private apiLabel(addOn: AccountAddOn): { name: string; description: string } | null {
    const labels = addOn.labels;
    if (!labels) return null;
    return (this.i18n.lang() === 'en' ? labels.en : labels.es) ?? null;
  }

  priceLabel(addOn: AccountAddOn): string {
    if (addOn.unitAmountCents === null) {
      return this.t().accAddOnNoPrice;
    }
    const price = this.money(addOn.unitAmountCents, addOn.currency ?? 'USD');
    const cycle = this.subscription()?.plan.billingCycle === 'Yearly' ? this.t().accAddOnPerYear : this.t().accAddOnPerMonth;
    return cycle.replace('{price}', price);
  }

  /** Motivo del bloqueo de cada fila; sin `blockedReason` (backend anterior), el texto de siempre. */
  blockedHint(addOn: AccountAddOn): string {
    const t = this.t();
    switch (addOn.blockedReason) {
      case 'MissingPrerequisite': {
        const name = this.prerequisiteName(addOn.missingKey ?? null);
        return name ? t.accAddOnsBlockedRequires.replaceAll('{name}', name) : t.accAddOnPrerequisiteMissing;
      }
      case 'SubscriptionStatus':
        return t.accAddOnSubscriptionNotActive;
      default:
        return t.accAddOnsBlockedHint;
    }
  }

  /** Lo que da y está en pausa por TaxOffix, por nombre; null si no hay nada (nunca la clave cruda). */
  comingSoonLabel(addOn: AccountAddOn): string | null {
    const keys = addOn.comingSoonKeys ?? [];
    if (keys.length === 0) return null;
    // Lo que no tiene nombre conocido no se nombra; sin ningún nombre, el texto general.
    const names = keys.map(key => this.capabilityName(key)).filter((name): name is string => !!name);
    const t = this.t();
    return names.length ? t.accAddOnComingSoon.replace('{names}', names.join(', ')) : t.accAddOnComingSoonGeneric;
  }

  /** Nombre de una clave en pausa: el que manda la API o el del diccionario. */
  private capabilityName(key: string): string | null {
    const fromApi = this.subscription()?.pausedCapabilities?.find(item => item.key === key);
    if (fromApi) return this.i18n.lang() === 'en' ? fromApi.nameEn : fromApi.nameEs;
    return this.prerequisiteName(key);
  }

  /** Nombre legible de la clave que falta; null si no se conoce (nunca la clave cruda). */
  private prerequisiteName(key: string | null): string | null {
    if (!key) return null;
    const lang = this.i18n.lang();
    const module = key.startsWith('module.') ? key.slice('module.'.length) : null;
    const entry = module ? MODULE_LABELS[module] : FEATURE_LABELS[key];
    if (!entry) return null;
    return module ? moduleLabel(module, lang) : lang === 'en' ? entry.en : entry.es;
  }

  activeDetail(addOn: AccountAddOn): string {
    if (!addOn.currentPeriodEndUtc) {
      return '';
    }
    const template = addOn.autoRenew ? this.t().accOvAddOnRenews : this.t().accOvAddOnEndsOn;
    return template.replace('{date}', this.date(addOn.currentPeriodEndUtc));
  }

  /**
   * Tras pagar, el add-on lo crea el webhook: se pollea el estado con espera creciente hasta que la intención
   * queda activada, y recién ahí se recarga la pantalla.
   */
  private followPayment(intentId: string | null): void {
    if (!intentId) {
      // Sin intención guardada (otra pestaña, storage bloqueado): la recarga normal ya la muestra.
      this.outcome.set('done');
      return;
    }
    const poll = (attempt: number): void => {
      if (attempt >= MAX_POLLS) {
        return;
      }
      setTimeout(() => {
        this.api.addOnCheckoutStatus(intentId).subscribe({
          next: status => {
            if (status.status === 'Provisioned') {
              this.outcome.set('done');
              this.load();
              return;
            }
            poll(attempt + 1);
          },
          error: () => poll(attempt + 1),
        });
      }, nextPollDelayMs(attempt, 1500, 15000));
    };
    poll(0);
  }

  private storeIntent(intentId: string): void {
    try {
      sessionStorage.setItem(INTENT_KEY, intentId);
    } catch {
      // Sin storage se pierde el seguimiento, no la compra: el webhook activa igual.
    }
  }

  private takeStoredIntent(): string | null {
    try {
      const stored = sessionStorage.getItem(INTENT_KEY);
      sessionStorage.removeItem(INTENT_KEY);
      return stored;
    } catch {
      return null;
    }
  }

  /** El backend es quien decide; la pantalla solo traduce su negativa. */
  private messageFor(err: unknown): string {
    const t = this.t();
    const throttled = throttleNotice(err, this.cooldown, t);
    if (throttled) {
      return throttled;
    }
    switch (apiErrorCode(err)) {
      case 'AddOn.AlreadyIncludedInPlan':
        return t.accAddOnAlreadyIncluded;
      case 'AddOn.AlreadyActive':
        return t.accAddOnAlreadyActive;
      case 'AddOn.CheckoutInProgress':
        return t.accAddOnInProgressError;
      case 'AddOn.MutexGroupConflict':
        return t.accAddOnMutexBlocked;
      case 'Subscription.CannotPurchaseAddOns':
        return t.accAddOnSubscriptionNotActive;
      case 'AddOn.PrerequisiteMissing':
        return t.accAddOnPrerequisiteMissing;
      default:
        return t.accAddOnBuyError;
    }
  }

  private group(eligibility: AccountAddOn['eligibility']): AccountAddOn[] {
    return (this.subscription()?.addOns ?? []).filter(addOn => addOn.eligibility === eligibility);
  }

  private money(cents: number, currency: string): string {
    return new Intl.NumberFormat(this.i18n.lang(), { style: 'currency', currency }).format(cents / 100);
  }

  private date(iso: string): string {
    return new Date(iso).toLocaleDateString(this.i18n.lang(), { year: 'numeric', month: 'short', day: 'numeric' });
  }
}
