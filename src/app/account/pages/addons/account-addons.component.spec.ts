import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AccountAddOn, AccountSubscription } from '@core/account/account-subscription.models';
import { AccountSubscriptionService } from '@core/account/account-subscription.service';
import { AccountSessionStore } from '@core/auth/account-session.store';
import { AccountPaymentOptionsService } from '@core/account/account-payment-options.service';
import { AccountAddOnsComponent } from './account-addons.component';

const PAYMENT_OPTIONS = [
  { provider: 'Stripe', method: 'Card', displayName: 'Card', enabled: true, priority: 0, disabledReason: null },
  { provider: 'PayPal', method: 'Wallet', displayName: 'PayPal', enabled: true, priority: 1, disabledReason: null },
];

/**
 * Provider seleccionado en el picker. `buy()` solo abre el picker: la compra real sale en
 * `onProviderPicked()`, así que en los tests encadenamos las dos llamadas.
 */
const PICKED = {
  provider: 'Stripe',
  method: 'Card',
  displayName: 'Stripe',
  enabled: true,
  priority: 1,
  disabledReason: null,
};

const me = {
  id: 'u1',
  name: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  actorType: 'TenantAdmin',
  tenant: { id: 't1', name: 'CoreTaxPro', subDomain: 'coretaxpro' },
  roles: [],
  permissions: ['addons.manage'],
};

function addOn(
  code: string,
  eligibility: AccountAddOn['eligibility'],
  overrides: Partial<AccountAddOn> = {},
): AccountAddOn {
  return {
    code,
    name: code,
    // El nombre visible sale de `modules` + MODULE_LABELS, no de `name` (que en la base va en español).
    modules: [code.replace('addon-', '').replace('.addon', '')],
    description: '',
    category: 'module',
    eligibility,
    unitAmountCents: 2900,
    currency: 'USD',
    tenantAddOnId: null,
    currentPeriodEndUtc: null,
    autoRenew: null,
    activeQuantity: 0,
    canStack: false,
    ...overrides,
  };
}

function subscription(
  addOns: AccountAddOn[],
  openAddOnCheckouts: AccountSubscription['openAddOnCheckouts'] = null,
): AccountSubscription {
  return {
    plan: {
      code: 'pro',
      name: 'Pro',
      status: 'Active',
      billingCycle: 'Monthly',
      currentCyclePriceCents: 4900,
      currency: 'USD',
      enabledModules: [],
      billingAccessBlocked: false,
      rank: 2,
    },
    period: {
      currentPeriodStartUtc: '2026-09-01T00:00:00Z',
      currentPeriodEndUtc: '2026-10-01T00:00:00Z',
      nextRenewalAtUtc: '2026-10-01T00:00:00Z',
      trialEndsAtUtc: null,
      cancelAtPeriodEnd: false,
      cancelledAtUtc: null,
    },
    pendingPlanChange: null,
    seats: { includedInPlan: 5, purchased: 0, total: 5 },
    addOns,
    openSeatCheckout: null,
    openAddOnCheckouts,
  };
}

function openCheckout(
  intentId: string,
  overrides: Partial<
    AccountSubscription['openAddOnCheckouts'] extends (infer U)[] | null ? U : never
  > = {},
) {
  return {
    intentId,
    addOnCode: 'sms.addon',
    addOnDisplayName: 'SMS',
    quantity: 1,
    totalCents: 2900,
    currency: 'USD',
    checkoutUrl: 'https://pay/x',
    expiresAtUtc: '2026-10-15T00:00:00Z',
    ...overrides,
  };
}

describe('AccountAddOnsComponent', () => {
  function create(
    addOns: AccountAddOn[],
    queryParam: string | null = null,
    overrides: object = {},
  ) {
    const api = {
      get: vi.fn(() => of(subscription(addOns))),
      addOnCheckoutStatus: vi.fn(() =>
        of({
          addOnPurchaseIntentId: 'i1',
          status: 'Pending',
          addOnCode: 'sms.addon',
          quantity: 1,
          proratedTotalCents: 2900,
          currency: 'USD',
          checkoutUrl: null,
        }),
      ),
      startAddOnCheckout: vi.fn(() =>
        of({
          addOnPurchaseIntentId: 'i1',
          checkoutUrl: 'https://pay/x',
          paymentId: 'p1',
          expiresAtUtc: '2026-09-26T00:00:00Z',
        }),
      ),
      addOnQuote: vi.fn((code: string, quantity: number) =>
        of({
          addOnCode: code,
          name: code,
          quantity,
          grossTotalCents: 1000 * quantity,
          discountCents: null,
          netTotalCents: 1000 * quantity,
          currency: 'USD',
          discountPercentBasisPoints: null,
          discountAmountCents: null,
        }),
      ),
      ...overrides,
    };
    TestBed.configureTestingModule({
      imports: [AccountAddOnsComponent],
      providers: [
        { provide: AccountSubscriptionService, useValue: api },
        { provide: AccountPaymentOptionsService, useValue: { getEnabled: () => of(PAYMENT_OPTIONS) } },
        { provide: AccountSessionStore, useValue: { me: signal(me) } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => queryParam } } },
        },
      ],
    });
    const fixture = TestBed.createComponent(AccountAddOnsComponent);
    fixture.detectChanges();
    return {
      fixture,
      component: fixture.componentInstance,
      page: fixture.nativeElement as HTMLElement,
      api,
    };
  }

  afterEach(() => {
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  // Aceptación de la fase: lo que el plan ya trae no se ofrece comprar.
  it('un add-on incluido en el plan se lista sin botón de compra', () => {
    const { page } = create([addOn('email.addon', 'Included')]);

    expect(page.textContent).toContain('Included in your plan');
    expect(page.querySelectorAll('button').length).toBe(0);
  });

  it('un add-on ya activo se lista sin botón de compra', () => {
    const { page } = create([
      addOn('sms.addon', 'Active', {
        currentPeriodEndUtc: '2026-10-01T00:00:00Z',
        autoRenew: true,
      }),
    ]);

    expect(page.textContent).toContain('Active');
    expect(page.querySelectorAll('button').length).toBe(0);
  });

  it('solo lo disponible ofrece comprarlo, con su precio', () => {
    const { component, page } = create([addOn('sms.addon', 'Available')]);

    expect(component.priceLabel(component.available()[0])).toContain('per month');
    expect(page.querySelector('button')?.textContent).toContain('Add to my plan');
  });

  it('comprar lleva al pago del proveedor', () => {
    const { component, api } = create([addOn('sms.addon', 'Available')]);

    component.buy(component.available()[0]);
    component.onProviderPicked(PICKED);

    expect(api.startAddOnCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        addOnCode: 'sms.addon',
        quantity: 1,
        autoRenew: true,
      }),
    );
    expect(api.startAddOnCheckout).not.toHaveBeenCalledWith(expect.objectContaining({ payerEmail: expect.anything() }));
  });

  it('un complemento acumulable se compra por cantidad, con cotización previa', () => {
    const { component, api, fixture, page } = create([addOn('addon.signature.requests_50', 'Available', { canStack: true })]);
    const target = component.available()[0];

    expect(page.querySelector('input[type="number"]')).not.toBeNull();
    component.setQuantity(target, 3);
    component.buy(target);
    fixture.detectChanges();

    expect(api.addOnQuote).toHaveBeenCalledWith('addon.signature.requests_50', 3);
    expect(component.quoteAmount()).toContain('30.00');
    component.onProviderPicked(PICKED);
    expect(api.startAddOnCheckout).toHaveBeenCalledWith(
      expect.objectContaining({ addOnCode: 'addon.signature.requests_50', quantity: 3 }),
    );
  });

  it('un complemento que no se acumula no ofrece cantidad y compra uno', () => {
    const { component, api, page } = create([addOn('sms.addon', 'Available')]);
    const target = component.available()[0];

    expect(page.querySelector('input[type="number"]')).toBeNull();
    component.setQuantity(target, 4);
    component.buy(target);
    component.onProviderPicked(PICKED);

    expect(api.startAddOnCheckout).toHaveBeenCalledWith(expect.objectContaining({ quantity: 1 }));
  });

  it('usa el nombre y la descripción en el idioma activo que manda la API', () => {
    const { page } = create([
      addOn('addon.external_drive', 'Available', {
        modules: [],
        labels: {
          en: { name: 'External Drive', description: 'Connect your own cloud' },
          es: { name: 'Nube externa', description: 'Conecta tu propia nube' },
        },
      }),
    ]);

    expect(page.textContent).toContain('External Drive');
    expect(page.textContent).toContain('Connect your own cloud');
  });

  it('explica que al plan le falta lo que el complemento amplía', () => {
    const { component, page, fixture } = create([addOn('sms.addon', 'Available')], null, {
      startAddOnCheckout: vi.fn(() =>
        throwError(() => new HttpErrorResponse({ status: 409, error: { code: 'AddOn.PrerequisiteMissing', params: { key: 'module.email' } } })),
      ),
    });

    component.buy(component.available()[0]);
    component.onProviderPicked(PICKED);
    fixture.detectChanges();

    expect(page.textContent).toContain("Your plan doesn't include what this add-on extends.");
  });

  it('no intenta comprar lo que el backend no marca como disponible', () => {
    const { component, api } = create([addOn('email.addon', 'Included')]);

    component.buy(component.included()[0]);

    expect(api.startAddOnCheckout).not.toHaveBeenCalled();
  });

  it('si el backend dice que el plan ya lo incluye, lo explica y recarga', () => {
    const conflict = new HttpErrorResponse({
      status: 409,
      error: { code: 'AddOn.AlreadyIncludedInPlan' },
    });
    const { component, api } = create([addOn('sms.addon', 'Available')], null, {
      startAddOnCheckout: vi.fn(() => throwError(() => conflict)),
    });

    component.buy(component.available()[0]);
    component.onProviderPicked(PICKED);

    expect(component.buyError()).toBe('Your plan already includes it.');
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  // Al volver del proveedor el add-on todavía no existe: lo crea el webhook, así que la intención se guarda
  // antes de irse y se sigue al volver.
  it('al comprar guarda la intención para poder seguirla al volver', () => {
    const { component } = create([addOn('sms.addon', 'Available')]);

    component.buy(component.available()[0]);
    component.onProviderPicked(PICKED);

    expect(sessionStorage.getItem('tv-account-addon-intent')).toBe('i1');
  });

  it('al volver con la intención guardada avisa que lo está activando', () => {
    sessionStorage.setItem('tv-account-addon-intent', 'i1');

    const { component, page } = create([addOn('sms.addon', 'Available')], 'success');

    expect(component.outcome()).toBe('paid');
    expect(page.textContent).toContain("We're activating your add-on");
    expect(sessionStorage.getItem('tv-account-addon-intent')).toBeNull();
  });

  it('al volver sin intención guardada lo da por hecho', () => {
    const { component } = create([addOn('sms.addon', 'Active')], 'success');

    expect(component.outcome()).toBe('done');
  });

  it('sin complementos para el plan lo dice', () => {
    const { page } = create([]);

    expect(page.textContent).toContain('No add-ons available for your plan yet.');
  });

  it('nombra el complemento con el mismo diccionario que la pantalla de Plan', () => {
    // El catálogo guarda el nombre en la base y solo en español ("Correo"), así que el MISMO módulo
    // salía como "Correo" en Add-ons y como "Integrated email" en Plan. Ahora los dos leen
    // MODULE_LABELS, y el nombre de la base solo queda de respaldo.
    const { page } = create([
      addOn('addon-email', 'Available', { name: 'Correo', modules: ['email'] }),
    ]);

    expect(page.textContent).toContain('Integrated email');
    expect(page.textContent).not.toContain('Correo');
  });

  it('el add-on de Financial Insights se nombra bien, nunca con el código', () => {
    const { page } = create([
      addOn('addon-financial', 'Available', { name: 'financial_insights', modules: ['financial_insights'] }),
    ]);

    expect(page.textContent).toContain('Financial Insights');
    expect(page.textContent).not.toContain('financial_insights');
  });

  it('el add-on de mileage se nombra bien, nunca con el código', () => {
    const { page } = create([addOn('addon-mileage', 'Available', { name: 'mileage', modules: ['mileage'] })]);

    expect(page.textContent).toMatch(/Mileage tracking|Registro de millaje/);
    expect(page.textContent).not.toContain('mileage');
  });

  it('si el complemento no aporta módulos, cae al nombre del catálogo', () => {
    // Un add-on de solo cupos (sin `module.*`) no tiene etiqueta que buscar.
    const { page } = create([
      addOn('addon-seats', 'Available', { name: 'Extra seats', modules: [] }),
    ]);

    expect(page.textContent).toContain('Extra seats');
  });

  describe('motivo de un complemento bloqueado', () => {
    const MUTEX_TEXT = 'You already have another add-on of the same type';

    function blockedRow(page: HTMLElement): string {
      return page.querySelector('[data-blocked-reason]')?.textContent ?? '';
    }

    it('por grupo excluyente: pide cancelar el otro primero', () => {
      const { page } = create([addOn('addon-x', 'Blocked', { blockedReason: 'MutexGroup', missingKey: null })]);

      expect(blockedRow(page)).toContain(MUTEX_TEXT);
    });

    it('por módulo que falta: lo nombra y pide añadirlo antes', () => {
      const { page } = create([
        addOn('addon-fi-extra', 'Blocked', { blockedReason: 'MissingPrerequisite', missingKey: 'module.financial_insights' }),
      ]);

      expect(blockedRow(page)).toContain('Requires Financial Insights. Add Financial Insights first.');
      expect(page.textContent).not.toContain(MUTEX_TEXT);
    });

    it('por módulo que falta: usa el mismo diccionario que Plan', () => {
      const { page } = create([
        addOn('addon-mail-extra', 'Blocked', { blockedReason: 'MissingPrerequisite', missingKey: 'module.email' }),
      ]);

      expect(blockedRow(page)).toContain('Requires Integrated email.');
    });

    it('por función que falta: la nombra con texto legible, no con la clave', () => {
      const { page } = create([
        addOn('addon-rec', 'Blocked', { blockedReason: 'MissingPrerequisite', missingKey: 'communication.recording_enabled' }),
      ]);

      expect(blockedRow(page)).toContain('Requires Call recording.');
      expect(page.textContent).not.toContain('communication.recording_enabled');
    });

    it('por clave desconocida: explica que el plan no trae lo que amplía', () => {
      const { page } = create([
        addOn('addon-new', 'Blocked', { blockedReason: 'MissingPrerequisite', missingKey: 'module.unknown_thing' }),
      ]);

      expect(blockedRow(page)).toContain("Your plan doesn't include what this add-on extends.");
      expect(page.textContent).not.toContain('unknown_thing');
    });

    it('por estado de la suscripción: dice que ahora no se puede comprar', () => {
      const { page } = create([addOn('addon-x', 'Blocked', { blockedReason: 'SubscriptionStatus', missingKey: null })]);

      expect(blockedRow(page)).toContain('Your subscription is not active.');
      expect(page.textContent).not.toContain(MUTEX_TEXT);
    });

    it('sin motivo (backend anterior): conserva el texto de siempre', () => {
      const { page } = create([addOn('addon-x', 'Blocked')]);

      expect(blockedRow(page)).toContain(MUTEX_TEXT);
    });
  });

  describe('cancelar un addon pending', () => {
    // Al volver con ?checkout=cancelled y una intención guardada, la pantalla ofrece cerrarla.
    function createWithPendingIntent(overrides: object = {}) {
      sessionStorage.setItem('tv-account-addon-intent', 'i1');
      return create([addOn('sms.addon', 'Available')], 'cancelled', overrides);
    }

    it('ofrece la tarjeta de cancelar cuando hay un intent pending', () => {
      const { component, page } = createWithPendingIntent();

      expect(component.pendingIntentId()).toBe('i1');
      expect(page.textContent).toContain('Cancel pending purchase');
    });

    it('si el usuario cierra el confirm, no se llama al endpoint', () => {
      const cancelPendingAddOnCheckout = vi.fn(() =>
        of({ alreadyCancelled: false, intentId: 'i1' }),
      );
      const { component } = createWithPendingIntent({ cancelPendingAddOnCheckout });

      component.openCancelConfirm('i1');
      component.dismissCancelConfirm();

      expect(cancelPendingAddOnCheckout).not.toHaveBeenCalled();
      expect(component.cancelNotice()).toBeNull();
    });

    it('cancelar llama al endpoint, muestra el toast y recarga', () => {
      const cancelPendingAddOnCheckout = vi.fn(() =>
        of({ alreadyCancelled: false, intentId: 'i1' }),
      );
      const { component, api } = createWithPendingIntent({ cancelPendingAddOnCheckout });

      component.openCancelConfirm('i1');
      component.cancelPending();

      expect(cancelPendingAddOnCheckout).toHaveBeenCalledWith('i1');
      expect(component.cancelNotice()).toEqual({ kind: 'ok' });
      expect(api.get).toHaveBeenCalledTimes(2); // recarga tras el cierre del intent
    });

    it('si el intent ya estaba cerrado, mensaje idempotente', () => {
      const { component } = createWithPendingIntent({
        cancelPendingAddOnCheckout: vi.fn(() => of({ alreadyCancelled: true, intentId: 'i1' })),
      });

      component.openCancelConfirm('i1');
      component.cancelPending();

      expect(component.cancelNotice()).toEqual({ kind: 'already' });
    });

    it('fallo del service → toast de error y vuelve a habilitar el botón', () => {
      const { component } = createWithPendingIntent({
        cancelPendingAddOnCheckout: vi.fn(() =>
          throwError(() => new HttpErrorResponse({ status: 500 })),
        ),
      });

      component.openCancelConfirm('i1');
      component.cancelPending();

      expect(component.cancelNotice()).toEqual({ kind: 'error' });
      expect(component.cancellingId()).toBeNull();
    });

    it('al cancelar limpia el intent del storage y del estado', () => {
      const { component } = createWithPendingIntent({
        cancelPendingAddOnCheckout: vi.fn(() => of({ alreadyCancelled: false, intentId: 'i1' })),
      });

      component.openCancelConfirm('i1');
      component.cancelPending();

      expect(component.pendingIntentId()).toBeNull();
      expect(sessionStorage.getItem('tv-account-addon-intent')).toBeNull();
    });
  });

  describe('snapshot con openAddOnCheckouts', () => {
    // Cuando el backend informa intents abiertos, la pantalla los lista aunque el navegador haya perdido el storage.
    function createWithSnapshot(
      openAddOnCheckouts: AccountSubscription['openAddOnCheckouts'],
      overrides: object = {},
      returned: string | null = null,
    ) {
      const api = {
        get: vi.fn(() => of(subscription([addOn('sms.addon', 'Available')], openAddOnCheckouts))),
        addOnCheckoutStatus: vi.fn(() =>
          of({
            addOnPurchaseIntentId: 'i1',
            status: 'Pending',
            addOnCode: 'sms.addon',
            quantity: 1,
            proratedTotalCents: 2900,
            currency: 'USD',
            checkoutUrl: null,
          }),
        ),
        startAddOnCheckout: vi.fn(() =>
          of({
            addOnPurchaseIntentId: 'i1',
            checkoutUrl: 'https://pay/x',
            paymentId: 'p1',
            expiresAtUtc: '2026-09-26T00:00:00Z',
          }),
        ),
        ...overrides,
      };
      TestBed.configureTestingModule({
        imports: [AccountAddOnsComponent],
        providers: [
          { provide: AccountSubscriptionService, useValue: api },
          { provide: AccountPaymentOptionsService, useValue: { getEnabled: () => of(PAYMENT_OPTIONS) } },
        { provide: AccountPaymentOptionsService, useValue: { getEnabled: () => of(PAYMENT_OPTIONS) } },
          { provide: AccountSessionStore, useValue: { me: signal(me) } },
          {
            provide: ActivatedRoute,
            useValue: { snapshot: { queryParamMap: { get: () => returned } } },
          },
        ],
      });
      const fixture = TestBed.createComponent(AccountAddOnsComponent);
      fixture.detectChanges();
      return {
        fixture,
        component: fixture.componentInstance,
        page: fixture.nativeElement as HTMLElement,
        api,
      };
    }

    it('con una intención abierta pinta su tarjeta con el nombre y el botón Resume', () => {
      const { component, page } = createWithSnapshot([
        openCheckout('i-snapshot', { addOnDisplayName: 'SMS' }),
      ]);

      expect(component.openCheckouts()).toHaveLength(1);
      expect(page.textContent).toContain('SMS');
      expect(page.textContent).toContain('Resume payment');
    });

    it('sin snapshot pero con intent en storage cae al fallback (sin Resume por falta de URL)', () => {
      sessionStorage.setItem('tv-account-addon-intent', 'i-legacy');
      const api = {
        get: vi.fn(() => of(subscription([addOn('sms.addon', 'Available')], null))),
        addOnCheckoutStatus: vi.fn(),
        startAddOnCheckout: vi.fn(),
      };
      TestBed.configureTestingModule({
        imports: [AccountAddOnsComponent],
        providers: [
          { provide: AccountSubscriptionService, useValue: api },
          { provide: AccountPaymentOptionsService, useValue: { getEnabled: () => of(PAYMENT_OPTIONS) } },
        { provide: AccountPaymentOptionsService, useValue: { getEnabled: () => of(PAYMENT_OPTIONS) } },
          { provide: AccountSessionStore, useValue: { me: signal(me) } },
          {
            provide: ActivatedRoute,
            useValue: { snapshot: { queryParamMap: { get: () => 'cancelled' } } },
          },
        ],
      });
      const fixture = TestBed.createComponent(AccountAddOnsComponent);
      fixture.detectChanges();
      const component = fixture.componentInstance;
      const page = fixture.nativeElement as HTMLElement;

      expect(component.openCheckouts()[0].intentId).toBe('i-legacy');
      expect(page.textContent).not.toContain('Resume payment');
      expect(page.textContent).toContain('Cancel pending purchase');
    });

    it('dice con qué proveedor empezó y ofrece pagar con el otro', () => {
      const { component, page, api } = createWithSnapshot([
        openCheckout('i-sms', { addOnCode: 'sms.addon', addOnDisplayName: 'SMS', checkoutProvider: 'PayPal' }),
      ]);

      expect(page.textContent).toContain('Resume with PayPal');
      expect(page.textContent).toContain('Pay with card instead');

      component.payWithOtherProvider(component.openCheckouts()[0]);

      expect(api.startAddOnCheckout).toHaveBeenCalledWith(
        expect.objectContaining({ addOnCode: 'sms.addon', provider: 'Stripe', method: 'Card' }),
      );
    });

    it('un cambio de tamaño abierto no ofrece cambiar de proveedor aquí', () => {
      const { page } = createWithSnapshot([
        openCheckout('i-up', {
          addOnCode: 'addon.storage.large',
          addOnDisplayName: 'Storage +10 GB',
          checkoutProvider: 'PayPal',
          upgradesTenantAddOnId: 'ta-1',
        }),
      ]);

      expect(page.textContent).toContain('Resume with PayPal');
      expect(page.textContent).not.toContain('instead');
    });

    it('con dos intentos abiertos pinta las dos tarjetas', () => {
      const { component, page } = createWithSnapshot([
        openCheckout('i-sms', { addOnCode: 'sms.addon', addOnDisplayName: 'SMS' }),
        openCheckout('i-email', { addOnCode: 'email.addon', addOnDisplayName: 'Email' }),
      ]);

      expect(component.openCheckouts()).toHaveLength(2);
      const titles = Array.from(page.querySelectorAll('h2')).map((h) => h.textContent ?? '');
      expect(titles.some((t) => t.includes('SMS'))).toBe(true);
      expect(titles.some((t) => t.includes('Email'))).toBe(true);
    });

    // Mientras se confirma el pago, ofrecer "Resume" o el otro método invitaba a pagar dos veces.
    it('al volver de pagar no ofrece pagar otra vez esa compra, pero sí las demás abiertas', () => {
      sessionStorage.setItem('tv-account-addon-intent', 'i-paid');

      const { component, page } = createWithSnapshot(
        [
          openCheckout('i-paid', { addOnCode: 'sms.addon', addOnDisplayName: 'SMS' }),
          openCheckout('i-email', { addOnCode: 'email.addon', addOnDisplayName: 'Email' }),
        ],
        {},
        'success',
      );

      expect(component.outcome()).toBe('paid');
      expect(component.openCheckouts().map(c => c.intentId)).toEqual(['i-email']);
      expect(page.textContent).not.toContain('SMS —');
    });

    it('cancelar sobre un intent del snapshot llama al service y recarga', () => {
      const cancelPendingAddOnCheckout = vi.fn(() =>
        of({ alreadyCancelled: false, intentId: 'i-snapshot' }),
      );
      const { component, api } = createWithSnapshot([openCheckout('i-snapshot')], {
        cancelPendingAddOnCheckout,
      });

      component.openCancelConfirm('i-snapshot');
      component.cancelPending();

      expect(cancelPendingAddOnCheckout).toHaveBeenCalledWith('i-snapshot');
      expect(api.get).toHaveBeenCalledTimes(2);
    });
  });

  describe('pausa de TaxOffix', () => {
    it('un complemento en pausa dice que lo pausó TaxOffix, que no se cobra y no ofrece comprar', () => {
      const { page } = create([
        addOn('crm-mobile.addon', 'Paused', { pausedAtUtc: '2026-12-01T00:00:00Z', comingSoonKeys: ['access.crm_mobile'] }),
      ]);

      expect(page.textContent).toContain('Paused by TaxOffix');
      expect(page.querySelector('[data-paused-note]')?.textContent).toContain('No charge');
      expect(page.querySelectorAll('button').length).toBe(0);
    });

    it('el paquete sigue a la venta y marca "Coming soon" la parte en pausa, con su nombre', () => {
      const { page } = create([addOn('mobile-bundle.addon', 'Available', { comingSoonKeys: ['access.crm_mobile'] })]);

      expect(page.querySelector('[data-coming-soon]')?.textContent).toContain('Coming soon: CRM mobile app');
      expect(page.querySelector('button')?.textContent).toContain('Add to my plan');
    });

    it('un paquete incluido en el plan también marca "Coming soon" la parte en pausa', () => {
      const { page } = create([addOn('mobile-bundle.addon', 'Included', { comingSoonKeys: ['access.crm_mobile'] })]);

      expect(page.querySelector('[data-coming-soon]')?.textContent).toContain('Coming soon: CRM mobile app');
    });

    it('nunca muestra la clave cruda de una parte en pausa sin nombre conocido', () => {
      const { page } = create([addOn('x.addon', 'Active', { comingSoonKeys: ['some.unknown_key'] })]);

      expect(page.querySelector('[data-coming-soon]')?.textContent).toContain('Part of this add-on is coming soon');
      expect(page.textContent).not.toContain('some.unknown_key');
    });
  });
});
