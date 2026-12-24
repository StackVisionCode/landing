import { CUSTOM_ELEMENTS_SCHEMA, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AccountSessionStore } from '@core/auth/account-session.store';
import { AccountSubscriptionStore } from '@core/account/account-subscription.store';
import { AccountSubscriptionService } from '@core/account/account-subscription.service';
import { AccountPaymentOption } from '@core/account/account-payment-options.service';
import { TranslationStore } from '@core/i18n/translation.store';
import { PaymentProviderPickerComponent } from './payment-provider-picker.component';

type BannerTone = 'info' | 'warning' | 'critical';

/**
 * Banner global del Account. Dos modos:
 *  - Pre-vencimiento (sub Active con ≤7 días al fin del período): solo informa, sin botón, porque el
 *    renew-checkout del backend rechaza estados Active y hoy no existe prepago del próximo ciclo.
 *  - Lapso (billingAccessBlocked): botón "Pay now" que arranca el checkout, único camino para
 *    recuperar el acceso.
 */
@Component({
  selector: 'app-account-expiry-banner',
  standalone: true,
  imports: [PaymentProviderPickerComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (visible()) {
      <div
        class="mx-4 my-3 flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 text-[13px] sm:mx-6"
        [class.border-sky-200]="tone() === 'info'"
        [class.bg-sky-50]="tone() === 'info'"
        [class.text-sky-900]="tone() === 'info'"
        [class.border-amber-200]="tone() === 'warning'"
        [class.bg-amber-50]="tone() === 'warning'"
        [class.text-amber-900]="tone() === 'warning'"
        [class.border-red-200]="tone() === 'critical'"
        [class.bg-red-50]="tone() === 'critical'"
        [class.text-red-900]="tone() === 'critical'"
        role="alert"
      >
        <ion-icon [name]="icon()" class="shrink-0 text-lg" aria-hidden="true"></ion-icon>
        <div class="min-w-0 flex-1">
          <p class="font-semibold">{{ title() }}</p>
          <p class="opacity-90">{{ message() }}</p>
        </div>
        @if (showPayButton()) {
          <button
            type="button"
            class="shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-semibold text-white transition-colors disabled:opacity-60"
            [class.bg-sky-700]="tone() === 'info'"
            [class.hover:bg-sky-800]="tone() === 'info'"
            [class.bg-amber-700]="tone() === 'warning'"
            [class.hover:bg-amber-800]="tone() === 'warning'"
            [class.bg-red-700]="tone() === 'critical'"
            [class.hover:bg-red-800]="tone() === 'critical'"
            [disabled]="working()"
            (click)="payNow()"
          >
            {{ working() ? t().payOpening : buttonLabel() }}
          </button>
        }
      </div>
    }
    <app-payment-provider-picker
      [open]="pickerOpen"
      (confirmed)="onProviderPicked($event)"
      (dismissed)="onProviderPickerDismissed()"
    />
  `,
})
export class AccountExpiryBannerComponent {
  private readonly store = inject(AccountSubscriptionStore);
  private readonly api = inject(AccountSubscriptionService);
  private readonly session = inject(AccountSessionStore);
  private readonly router = inject(Router);
  private readonly i18n = inject(TranslationStore);
  readonly t = this.i18n.t;

  readonly working = signal(false);

  readonly tone = computed<BannerTone>(() => {
    if (this.store.billingAccessBlocked()) return 'critical';
    if (this.store.paymentFailed()) return 'warning';
    const d = this.store.daysUntilRenewal();
    if (d === null) return 'info';
    if (d <= 1) return 'critical';
    if (d <= 3) return 'warning';
    return 'info';
  });

  readonly visible = computed(() => {
    if (this.store.billingAccessBlocked()) return true;
    // PastDue: el cobro falló pero aún no se cortó el acceso. Sin este branch no se pintaba banner
    // y el admin veía solo "Status: Payment failed" en Overview sin CTA para pagar.
    if (this.store.paymentFailed()) return true;
    if (this.store.cancelAtPeriodEnd()) return false;
    const d = this.store.daysUntilRenewal();
    return d !== null && d >= 0 && d <= 7;
  });

  /** Pay now funciona tanto en lapso (recupera acceso) como en pre-vencimiento (prepaga el próximo ciclo). */
  readonly showPayButton = computed(() => this.visible());

  readonly icon = computed(() => {
    const t = this.tone();
    if (t === 'critical') return 'alert-circle-outline';
    if (t === 'warning') return 'time-outline';
    return 'calendar-outline';
  });

  readonly title = computed(() => {
    if (this.store.billingAccessBlocked()) return this.t().accBannerPausedTitle;
    if (this.store.paymentFailed()) return this.t().accBannerFailedTitle;
    const d = this.store.daysUntilRenewal();
    if (d === null) return this.t().accBannerNeutralTitle;
    if (d <= 0) return this.t().accBannerEndsToday;
    if (d === 1) return this.t().accBannerEndsTomorrow;
    return this.t().accBannerEndsInDays.replace('{days}', String(d));
  });

  /** Variante por preferencia; 'loading' mantiene el copy neutro mientras no responde. */
  readonly preferenceVariant = computed<'auto-with-pm' | 'auto-no-pm' | 'manual' | 'loading'>(() => {
    const pref = this.store.preference();
    if (!pref) return 'loading';
    if (pref.mode === 'Manual') return 'manual';
    return pref.defaultPaymentMethod ? 'auto-with-pm' : 'auto-no-pm';
  });

  readonly message = computed(() => {
    if (this.store.billingAccessBlocked())
      return this.t().accBannerPausedBody;
    if (this.store.paymentFailed())
      return this.t().accBannerFailedBody;
    const d = this.store.daysUntilRenewal();
    const periodEnd = this.store.summary()?.period.currentPeriodEndUtc;
    const when = periodEnd ? new Date(periodEnd).toLocaleDateString(this.i18n.lang(), { month: 'long', day: 'numeric', year: 'numeric' }) : null;
    const pref = this.store.preference();
    const pm = pref?.defaultPaymentMethod;
    switch (this.preferenceVariant()) {
      case 'auto-with-pm':
        return when && pm
          ? this.t()
              .accBannerAutoCard.replace('{brand}', pm.brand)
              .replace('{last4}', pm.last4)
              .replace('{date}', when)
          : this.t().accBannerAutoCardNoDate;
      case 'auto-no-pm':
        return when
          ? this.t().accBannerAutoNoCard.replace('{date}', when)
          : this.t().accBannerAutoNoCardNoDate;
      case 'manual':
        return when
          ? this.t().accBannerManual.replace('{date}', when)
          : this.t().accBannerManualNoDate;
      case 'loading':
      default:
        return this.t().accBannerNeutralBody;
    }
  });

  readonly buttonLabel = computed(() => {
    if (this.store.billingAccessBlocked()) return this.t().accBannerPay;
    switch (this.preferenceVariant()) {
      case 'auto-with-pm':
        return this.t().accBannerManage;
      case 'auto-no-pm':
        return this.t().accBannerAddCard;
      default:
        return this.t().accBannerPay;
    }
  });

  readonly pickerOpen = signal(false);

  payNow(): void {
    // En Automatic con PM el botón "Manage billing" no cobra: lleva al plan a gestionar.
    // Lo mismo "Add card": por ahora reusa la misma ruta y el flujo de guardar tarjeta vive allí.
    if (!this.store.billingAccessBlocked() && this.preferenceVariant() === 'auto-with-pm') {
      void this.router.navigate(['/account/plan']);
      return;
    }
    const email = this.session.me()?.email;
    if (this.working() || !email) return;
    // Abre el picker; la llamada al checkout real la dispara el user al confirmar provider.
    this.pickerOpen.set(true);
  }

  onProviderPickerDismissed(): void {
    this.pickerOpen.set(false);
  }

  onProviderPicked(option: AccountPaymentOption): void {
    const email = this.session.me()?.email;
    if (!email) {
      this.pickerOpen.set(false);
      return;
    }
    this.pickerOpen.set(false);
    this.working.set(true);
    const back = `${window.location.origin}/account/plan`;
    this.api
      .startRenewCheckout({
        successUrl: `${back}?checkout=success`,
        cancelUrl: `${back}?checkout=cancelled`,
        provider: option.provider,
        method: option.method,
      })
      .subscribe({
        next: checkout => window.location.assign(checkout.checkoutUrl),
        error: () => {
          this.working.set(false);
          void this.router.navigate(['/account/plan']);
        },
      });
  }
}
