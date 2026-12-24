import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AccountSubscription, PlanChangePreview } from '@core/account/account-subscription.models';
import { AccountSubscriptionService } from '@core/account/account-subscription.service';
import { AccountSessionStore } from '@core/auth/account-session.store';
import { PlanResponse } from '@core/plans/plans.models';
import { PlansService } from '@core/plans/plans.service';
import { BillingPreferenceService } from '@core/account/billing-preference.service';
import { AccountPlanComponent } from './account-plan.component';

/** Provider seleccionado en el picker. `confirm()` de un upgrade y `renew()` solo abren el picker: el
 *  checkout real sale en `onProviderPicked()`, así que en los tests encadenamos ambas llamadas. */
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
  permissions: ['subscription.plan.change'],
};

function plan(code: string, monthly: number, maxUsers: number, rank = 0, name = code): PlanResponse {
  return {
    id: code,
    code,
    name,
    description: '',
    tier: 'Standard',
    monthlyPriceUsd: monthly,
    supportedBillingCycles: ['Monthly'],
    pricesUsdByCycle: { Monthly: monthly },
    maxUsers,
    maxPendingInvitations: 5,
    storageQuotaBytes: 0,
    enabledModules: ['documents'],
    rank,
    isFeatured: false,
  };
}

function subscription(): AccountSubscription {
  return {
    plan: {
      code: 'pro',
      name: 'Pro',
      status: 'Active',
      billingCycle: 'Monthly',
      currentCyclePriceCents: 4900,
      currency: 'USD',
      enabledModules: ['documents'],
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
    seats: { includedInPlan: 10, purchased: 0, total: 10 },
    addOns: [],
    openSeatCheckout: null,
    openAddOnCheckouts: null,
  };
}

function preview(overrides: Partial<PlanChangePreview> = {}): PlanChangePreview {
  return {
    direction: 'Downgrade',
    toPlanCode: 'starter',
    toPlanName: 'starter',
    billingCycle: 'Monthly',
    amountCents: 1900,
    currency: 'USD',
    currentAmountCents: 4900,
    chargedNow: false,
    effectiveAtUtc: '2026-10-01T00:00:00Z',
    seatsAfterChange: 3,
    occupiedSeats: 2,
    blocked: false,
    blockedReason: null,
    ...overrides,
  };
}

describe('AccountPlanComponent', () => {
  function create(
    overrides: object = {},
    queryParam: string | null = null,
    onSale: PlanResponse[] = [plan('pro', 49, 10, 2), plan('starter', 19, 3, 1)],
    preference: object = { mode: 'Manual', hasActiveMandate: false },
  ) {
    const api = {
      get: vi.fn(() => of(subscription())),
      planChangePreview: vi.fn(() => of(preview())),
      changePlan: vi.fn(() => of({ status: 'PaymentProcessing', planChangeRequestId: 'r1', checkoutUrl: null })),
      cancelSubscription: vi.fn(() => of(void 0)),
      resumeSubscription: vi.fn(() => of(void 0)),
      entitlementCatalog: vi.fn(() =>
        of([
          {
            key: 'email.max_connected_mailboxes',
            labels: { en: { name: 'Connected mailboxes', description: '' }, es: { name: 'Buzones conectados', description: '' } },
          },
          {
            key: 'access.client_mobile',
            labels: { en: { name: 'Client mobile app', description: '' }, es: { name: 'App móvil del cliente', description: '' } },
          },
        ]),
      ),
      ...overrides,
    };
    const plansApi = { getPlans: vi.fn(() => of(onSale)) };
    const billingPref = {
      get: vi.fn(() => of(preference)),
      set: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [AccountPlanComponent],
      providers: [
        { provide: AccountSubscriptionService, useValue: api },
        { provide: PlansService, useValue: plansApi },
        { provide: BillingPreferenceService, useValue: billingPref },
        { provide: AccountSessionStore, useValue: { me: signal(me) } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => queryParam } } } },
      ],
    });
    const fixture = TestBed.createComponent(AccountPlanComponent);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement, api };
  }

  afterEach(() => TestBed.resetTestingModule());

  it('solo destaca el siguiente plan hacia arriba', () => {
    const { component } = create({}, null, [
      plan('starter', 19, 3, 1),
      plan('pro', 49, 10, 2),
      plan('firm', 99, 20, 3),
      plan('enterprise', 199, 50, 4),
    ]);

    expect(component.columns().filter(option => component.isNextUp(option)).map(option => option.code)).toEqual(['firm']);
  });

  it('con el acceso cortado no destaca ningún plan: lo primero es renovar', () => {
    const blocked = subscription();
    blocked.plan.billingAccessBlocked = true;
    const { component } = create({ get: vi.fn(() => of(blocked)) }, null, [plan('pro', 49, 10, 2), plan('firm', 99, 20, 3)]);

    expect(component.columns().some(option => component.isNextUp(option))).toBe(false);
  });

  describe('cobro automático', () => {
    // El permiso se firmó con el plan anterior ($39): tras subir de plan se cobra el precio vigente.
    const automatic = {
      mode: 'Automatic',
      providerCode: 'stripe',
      hasActiveMandate: true,
      agreedAmountCents: 3900,
      agreedCurrency: 'USD',
      defaultPaymentMethod: { brand: 'visa', last4: '4242', expMonth: 12, expYear: 2034 },
    };
    const onPro = (cancelAtPeriodEnd = false) => {
      const current = subscription();
      current.plan.currentCyclePriceCents = 6900;
      current.plan.currency = 'USD';
      current.period.nextRenewalAtUtc = '2027-01-12T00:00:00Z';
      current.period.cancelAtPeriodEnd = cancelAtPeriodEnd;
      return { get: vi.fn(() => of(current)) };
    };

    it('anuncia el precio del plan vigente y la tarjeta guardada', () => {
      const { page } = create(onPro(), null, undefined, automatic);

      expect(page.textContent).toContain('$69');
      expect(page.textContent).not.toContain('$39');
      expect(page.textContent).toContain('4242');
    });

    it('con la cancelación programada no anuncia un próximo cobro', () => {
      const { component } = create(onPro(true), null, undefined, automatic);

      expect(component.nextChargeLabel()).toBe('');
    });
  });

  /**
   * Con el acceso cortado el Account solo decía que estaba bloqueado: quien se quedaba sin acceso tenía que
   * volver al espacio de trabajo a pagar. Ahora la salida está donde se mira.
   */
  it('con un solo usuario lo dice en singular', () => {
    const { component } = create({ planChangePreview: vi.fn(() => of(preview({ seatsAfterChange: 1 }))) });
    const starter = plan('starter', 19, 1, 1);

    expect(component.seatsLabel(starter)).toBe('Up to 1 user');
    component.preview.set(preview({ seatsAfterChange: 1 }) as never);
    expect(component.seatsAfterLabel()).toBe('The new plan gives you 1 seat and you are using 2.');
  });

  it('con el acceso cortado ofrece renovar y sale al pago', () => {
    const blocked = subscription();
    blocked.plan.billingAccessBlocked = true;
    const startRenewCheckout = vi.fn(() =>
      of({ renewalIntentId: 'r1', checkoutUrl: 'https://pay/renew', paymentId: 'p1', expiresAtUtc: '2026-10-01T00:00:00Z' })
    );
    const assign = vi.fn();
    vi.stubGlobal('location', { origin: 'https://site', assign, href: 'https://site/account/plan' });

    const { component, page } = create({ get: vi.fn(() => of(blocked)), startRenewCheckout });

    expect(component.needsRenewal()).toBe(true);
    expect(page.textContent).toContain(component.t().accRenewCta);

    component.renew();
    component.onProviderPicked(PICKED);

    expect(startRenewCheckout).toHaveBeenCalledOnce();
    expect(assign).toHaveBeenCalledWith('https://pay/renew');
    vi.unstubAllGlobals();
  });

  it('con el acceso al día no ofrece renovar', () => {
    const { component, page } = create();

    expect(component.needsRenewal()).toBe(false);
    expect(page.textContent).not.toContain(component.t().accRenewCta);
  });


  // F8: un plan retirado de la venta sigue siendo el de la oficina; solo los que se venden son destino.
  it('muestra el plan contratado aunque ya no esté a la venta, como "Your plan"', () => {
    const { component, page } = create({}, null, [plan('enterprise', 99, 3, 3, 'Enterprise')]);

    expect(component.columns().map(p => p.code)).toEqual(['pro', 'enterprise']);
    expect(component.isCurrent(component.columns()[0])).toBe(true);
    expect(page.textContent).toContain('Pro');
    expect(page.textContent).toContain(component.t().accPlanCurrent);
    expect(page.querySelectorAll('button').length).toBeGreaterThan(0);
    expect(component.destinations().map(p => p.code)).toEqual(['enterprise']);
  });

  it('el cambio pendiente dice el nombre del plan, no su código', () => {
    const pending = subscription();
    pending.pendingPlanChange = {
      kind: 'Upgrade',
      id: 'r1',
      fromPlanCode: 'pro',
      toPlanCode: 'enterprise',
      toBillingCycle: 'Monthly',
      status: 'AwaitingPayment',
      requestedAtUtc: '2026-09-10T00:00:00Z',
      effectiveAtUtc: null,
      chargeAmountCents: 9900,
      chargeCurrency: 'USD',
      checkoutUrl: null,
    };

    const { component } = create({ get: vi.fn(() => of(pending)) }, null, [plan('enterprise', 99, 3, 3, 'Enterprise')]);

    expect(component.pendingLabel()).toContain('Enterprise');
    expect(component.pendingLabel()).not.toContain('enterprise');
  });

  it('la comparación dice que push e in-app van incluidos solo en los planes con Campaigns', () => {
    const withCampaigns = { ...plan('pro', 49, 10, 2), enabledModules: ['documents', 'campaigns'] };
    const { page } = create({}, null, [withCampaigns, plan('starter', 19, 3, 1)]);

    const line = Array.from(page.querySelectorAll('[data-free-channels]'));
    expect(line.length).toBe(1);
    expect(line[0].textContent).toContain('Push & in-app notifications included (fair-use limits)');
    expect(line[0].textContent).not.toMatch(/\d/);
  });

  it('lista los planes de más barato a más caro y marca el contratado', () => {
    const { component, page } = create();

    expect(component.plans().map(p => p.code)).toEqual(['starter', 'pro']);
    expect(component.isCurrent(component.plans()[1])).toBe(true);
    expect(page.textContent).toContain('Your plan');
  });

  // Nada se pide sin ver antes qué pasaría: el total y la fecha los calcula el backend.
  it('elegir un plan pide la vista previa antes de cambiar nada', () => {
    const { component, api } = create();

    component.choose(component.plans()[0]);

    expect(api.planChangePreview).toHaveBeenCalledWith('starter', 'Monthly');
    expect(api.changePlan).not.toHaveBeenCalled();
    expect(component.previewLabel()).toContain('You keep your current plan until');
  });

  it('la vista previa de un upgrade dice el total que se cobra ahora', () => {
    const { component } = create({
      planChangePreview: vi.fn(() =>
        of(preview({ direction: 'Upgrade', chargedNow: true, effectiveAtUtc: null, amountCents: 4900 }))
      ),
    });

    component.choose(component.plans()[0]);

    expect(component.previewLabel()).toContain('charged $49.00 now');
  });

  // Aceptación de la fase: un downgrade que no entra se explica y se bloquea.
  it('un downgrade que no entra se explica y no se puede confirmar', () => {
    const { component, api, fixture } = create({
      planChangePreview: vi.fn(() =>
        of(preview({ blocked: true, blockedReason: 'Subscription.DowngradeExceedsSeats', occupiedSeats: 8 }))
      ),
    });

    component.choose(component.plans()[0]);
    fixture.detectChanges();
    component.confirm();

    expect(api.changePlan).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain("That plan doesn't fit your office yet");
  });

  it('la vista previa lista lo que cambia, con los nombres del catálogo', () => {
    const { component, fixture } = create({
      planChangePreview: vi.fn(() =>
        of(
          preview({
            consequences: [
              { type: 'feature_removed', key: 'access.client_mobile', from: 'True', to: 'False', used: null, blocking: false },
              { type: 'limit_reduced', key: 'email.max_connected_mailboxes', from: 'unlimited', to: '5', used: null, blocking: false },
              { type: 'module_removed', key: 'module.email', from: 'True', to: 'False', used: null, blocking: false },
            ],
          }),
        ),
      ),
    });

    component.choose(component.plans()[0]);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('What changes with this plan');
    expect(text).toContain("You'll lose Client mobile app.");
    expect(text).toContain('Connected mailboxes: Unlimited → 5.');
    expect(text).toContain("You'll lose Integrated email.");
  });

  it('un downgrade que excede una capacidad se explica y no se puede confirmar', () => {
    const { component, api, fixture } = create({
      planChangePreview: vi.fn(() =>
        of(
          preview({
            blocked: true,
            blockedReason: 'Subscription.DowngradeExceedsCapacity',
            consequences: [
              { type: 'over_capacity', key: 'email.max_connected_mailboxes', from: 'unlimited', to: '2', used: 3, blocking: true },
            ],
          }),
        ),
      ),
    });

    component.choose(component.plans()[0]);
    fixture.detectChanges();
    component.confirm();
    fixture.detectChanges();

    expect(api.changePlan).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain(
      "You're using 3 Connected mailboxes and the new plan includes 2. Free up some before changing plans.",
    );
  });

  it('sin espacio para los archivos, lo dice en GB y no se puede confirmar', () => {
    const { component, api, fixture } = create({
      planChangePreview: vi.fn(() =>
        of(
          preview({
            blocked: true,
            blockedReason: 'Subscription.DowngradeExceedsCapacity',
            consequences: [
              {
                type: 'over_capacity',
                key: 'storage.max_bytes',
                from: String(120 * 1024 ** 3),
                to: String(50 * 1024 ** 3),
                used: 60 * 1024 ** 3,
                blocking: true,
              },
            ],
          }),
        ),
      ),
    });

    component.choose(component.plans()[0]);
    fixture.detectChanges();
    component.confirm();

    expect(api.changePlan).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain(
      "You're using 60 GB of storage and the new plan gives you 50 GB. Free up space or add storage before changing plans.",
    );
  });

  it('si no se pudo medir el almacenamiento, pide reintentar', () => {
    const { component, fixture } = create({
      planChangePreview: vi.fn(() => of(preview({ blocked: true, blockedReason: 'AddOn.StorageUsageUnavailable' }))),
    });

    component.choose(component.plans()[0]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain("We couldn't check your storage. Please try again in a moment.");
  });

  it('si el backend rechaza al confirmar por capacidad, lo dice con sus datos', () => {
    const { component, fixture } = create({
      changePlan: vi.fn(() =>
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: {
                code: 'Subscription.DowngradeExceedsCapacity',
                message: 'backend text',
                params: { key: 'email.max_connected_mailboxes', used: 3, limit: 2 },
              },
            }),
        ),
      ),
    });
    component.choose(component.plans()[0]);
    fixture.detectChanges();

    component.confirm();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      "You're using 3 Connected mailboxes and the new plan includes 2. Free up some before changing plans.",
    );
  });

  it('sin consecuencias calculadas no pinta la lista', () => {
    const { component, fixture } = create({ planChangePreview: vi.fn(() => of(preview({ consequences: null }))) });

    component.choose(component.plans()[0]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('What changes with this plan');
  });

  it('confirmar un downgrade lo agenda y lo dice', () => {
    const { component, api } = create();
    component.choose(component.plans()[0]);

    component.confirm();

    expect(api.changePlan).toHaveBeenCalledWith(
      expect.objectContaining({ planCode: 'starter', billingCycle: 'Monthly', successUrl: null })
    );
    expect(component.outcome()).toBe('Done. Your plan changes at the end of the current period.');
  });

  // El backend exige confirmar la contraseña para cambiar de plan (D5).
  it('si el backend pide confirmar la contraseña, muestra el diálogo', () => {
    const stepUp = new HttpErrorResponse({ status: 401, error: { code: 'Auth.ReauthenticationRequired' } });
    const { component } = create({ changePlan: vi.fn(() => throwError(() => stepUp)) });
    component.choose(component.plans()[0]);

    component.confirm();

    expect(component.stepUpNeeded()).toBe(true);
    expect(component.error()).toBeNull();
  });

  // Sin método en archivo el upgrade se paga por redirect: la pantalla manda al proveedor.
  it('confirmar un upgrade manda a pagar al proveedor', () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, origin: 'https://app.test', assign });
    const { component, api } = create({
      planChangePreview: vi.fn(() => of(preview({ direction: 'Upgrade', chargedNow: true, effectiveAtUtc: null }))),
      changePlan: vi.fn(() =>
        of({ status: 'PaymentProcessing', planChangeRequestId: 'r1', checkoutUrl: 'https://pay/upgrade' })
      ),
    });
    component.choose(component.plans()[0]);

    component.confirm();
    component.onProviderPicked(PICKED);

    expect(api.changePlan).toHaveBeenCalledWith(
      expect.objectContaining({ successUrl: expect.stringContaining('checkout=success') })
    );
    expect(assign).toHaveBeenCalledWith('https://pay/upgrade');
    vi.unstubAllGlobals();
  });

  it('un upgrade a medio pagar se puede retomar', () => {
    const pending = {
      kind: 'Upgrade' as const,
      id: 'r1',
      fromPlanCode: 'starter',
      toPlanCode: 'pro',
      toBillingCycle: null,
      status: 'AwaitingPayment',
      requestedAtUtc: '2026-09-25T00:00:00Z',
      effectiveAtUtc: null,
      chargeAmountCents: 4900,
      chargeCurrency: 'USD',
      checkoutUrl: 'https://pay/resume',
    };
    const { component, page } = create({
      get: vi.fn(() => of({ ...subscription(), pendingPlanChange: pending })),
    });

    expect(component.openUpgrade()).toBe('https://pay/resume');
    expect(page.textContent).toContain('Finish payment');

    // Al volver de pagarlo ya no se ofrece pagar otra vez.
    component.checkoutOutcome.set('paid');
    expect(component.openUpgrade()).toBeNull();
  });

  it('al volver del proveedor tras pagar avisa que lo está aplicando', () => {
    const { component, page } = create({}, 'success');

    expect(component.checkoutOutcome()).toBe('paid');
    expect(page.textContent).toContain("We're applying your new plan");
  });

  // Aceptación de la fase: cancelar hoy mantiene el acceso hasta el fin del período y no reembolsa.
  it('cancelar avisa hasta cuándo llega el acceso y no corta nada', () => {
    const { component, page, api } = create();

    component.openCancel();
    component.cancelReason.set('too expensive');
    component.confirmCancel();

    expect(api.cancelSubscription).toHaveBeenCalledWith('too expensive');
    expect(component.outcome()).toContain('Your subscription will end on');
    expect(page.textContent).toContain('No refund is issued.');
  });

  // El backend exige confirmar la contraseña también para cancelar (D5).
  it('si el backend pide la contraseña para cancelar, muestra el diálogo y reintenta lo mismo', () => {
    const stepUp = new HttpErrorResponse({ status: 401, error: { code: 'Auth.ReauthenticationRequired' } });
    const cancelSubscription = vi.fn(() => throwError(() => stepUp));
    const { component } = create({ cancelSubscription });
    component.openCancel();

    component.confirmCancel();

    expect(component.stepUpNeeded()).toBe(true);
    expect(component.cancelError()).toBeNull();

    component.onStepUpConfirmed();
    expect(cancelSubscription).toHaveBeenCalledTimes(2);
  });

  // Aceptación de la fase: "Resume" lo revierte sin cobro.
  it('con la cancelación agendada se ofrece conservarla y deshacerlo', () => {
    const scheduled = subscription();
    scheduled.period.cancelAtPeriodEnd = true;
    const { component, page, api } = create({ get: vi.fn(() => of(scheduled)) });

    expect(component.cancelScheduled()).toBe(true);
    expect(page.textContent).toContain('Your subscription ends on');

    component.resume();

    expect(api.resumeSubscription).toHaveBeenCalled();
    expect(component.outcome()).toBe('Your subscription continues as normal.');
  });

  describe('cambiar de mensual a anual', () => {
    const yearlyPro = (): PlanResponse => ({
      ...plan('pro', 49, 10, 2),
      supportedBillingCycles: ['Monthly', 'Yearly'],
      pricesUsdByCycle: { Monthly: 49, Yearly: 490 },
    });

    it('el selector muestra los precios del ciclo elegido', () => {
      const { component } = create({}, null, [yearlyPro()]);

      component.setCycle('Yearly');

      expect(component.priceLabel(component.plans()[0])).toContain('$490');
    });

    it('con otro ciclo, el plan actual se puede elegir y pide la vista previa de ese ciclo', () => {
      const { component, api, fixture } = create({}, null, [yearlyPro()]);

      component.setCycle('Yearly');
      fixture.detectChanges();
      component.choose(component.plans()[0]);

      expect(api.planChangePreview).toHaveBeenCalledWith('pro', 'Yearly');
      expect(fixture.nativeElement.textContent).toContain('Switch to yearly billing');
    });

    it('la vista previa detalla cada cosa que se cobra y el ahorro', () => {
      const { component, fixture } = create(
        {
          planChangePreview: vi.fn(() =>
            of(
              preview({
                direction: 'Upgrade',
                chargedNow: true,
                effectiveAtUtc: null,
                amountCents: 78_000,
                savingsCents: 13_200,
                lines: [
                  { kind: 'Plan', description: 'Pro — yearly', quantity: 1, unitAmountCents: 49_000, amountCents: 49_000 },
                  { kind: 'AddOn', description: 'Email — yearly', quantity: 1, unitAmountCents: 29_000, amountCents: 29_000 },
                ],
              })
            )
          ),
        },
        null,
        [yearlyPro()]
      );

      component.setCycle('Yearly');
      component.choose(component.plans()[0]);
      fixture.detectChanges();

      const text = fixture.nativeElement.textContent as string;
      expect(text).toContain('Pro — yearly');
      expect(text).toContain('Email — yearly');
      expect(text).toContain('$290.00');
      expect(text).toContain('You save $132.00 a year');
    });

    it('con un descuento vigente, la vista previa lo muestra y el total ya lo descuenta', () => {
      const { component, fixture } = create(
        {
          planChangePreview: vi.fn(() =>
            of(
              preview({
                direction: 'Upgrade',
                chargedNow: true,
                effectiveAtUtc: null,
                amountCents: 39_200,
                discountCents: 9_800,
                discountLabel: 'Promo code SPRI...0420 \u00b7 20% off',
                lines: [
                  { kind: 'Plan', description: 'Pro \u2014 yearly', quantity: 1, unitAmountCents: 49_000, amountCents: 49_000 },
                ],
              })
            )
          ),
        },
        null,
        [yearlyPro()]
      );

      component.setCycle('Yearly');
      component.choose(component.plans()[0]);
      fixture.detectChanges();

      const text = fixture.nativeElement.textContent as string;
      expect(text).toContain('Promo code SPRI...0420 \u00b7 20% off (\u2212$98.00)');
      expect(text).toContain('$392.00');
    });

    it('si un extra lo impide, dice por qué y no se puede confirmar', () => {
      const { component, api, fixture } = create(
        {
          planChangePreview: vi.fn(() =>
            of(
              preview({
                direction: 'Upgrade',
                chargedNow: true,
                blocked: true,
                blockedReason: 'Subscription.CycleSwitch.ExtraPastDue',
                blockedMessage: 'An add-on or seat has a pending payment. Settle it before changing the billing cycle.',
              })
            )
          ),
        },
        null,
        [yearlyPro()]
      );

      component.setCycle('Yearly');
      component.choose(component.plans()[0]);
      fixture.detectChanges();
      component.confirm();

      expect(api.changePlan).not.toHaveBeenCalled();
      expect(fixture.nativeElement.textContent).toContain('has a pending payment');
    });

    it('si la edición contratada no tiene precio anual, no ofrece el cambio y dice por qué', () => {
      const monthlyOnly = { ...subscription(), plan: { ...subscription().plan, billingCycles: ['Monthly'] } };
      const { component, fixture } = create({ get: vi.fn(() => of(monthlyOnly)) }, null, [yearlyPro()]);

      component.setCycle('Yearly');
      fixture.detectChanges();

      const text = fixture.nativeElement.textContent as string;
      expect(component.switchesCycle(component.plans()[0])).toBe(false);
      expect(text).not.toContain('Switch to yearly billing');
      expect(text).toContain('Your plan edition is only billed monthly');
    });

    it('si el backend rechaza el cambio, muestra su motivo y no el genérico', () => {
      const rejected = new HttpErrorResponse({
        status: 400,
        error: { code: 'Plan.NoPriceTier', message: 'Plan pro has no price for billing cycle Yearly.' },
      });
      const { component, fixture } = create(
        { planChangePreview: vi.fn(() => throwError(() => rejected)) },
        null,
        [yearlyPro()]
      );

      component.setCycle('Yearly');
      component.choose(component.plans()[0]);
      fixture.detectChanges();

      const text = fixture.nativeElement.textContent as string;
      expect(text).toContain('Plan pro has no price for billing cycle Yearly.');
      expect(text).not.toContain("We couldn't change your plan");
    });
  });

  it('el plan que ya tiene no se puede elegir', () => {
    const { component, api } = create();

    component.choose(component.plans()[1]);

    expect(api.planChangePreview).not.toHaveBeenCalled();
    expect(component.error()).toBe("That's the plan you already have.");
  });

  describe('cancelar un upgrade pending', () => {
    const pendingUpgrade = {
      kind: 'Upgrade' as const,
      id: 'r1',
      fromPlanCode: 'starter',
      toPlanCode: 'pro',
      toBillingCycle: null,
      status: 'AwaitingPayment',
      requestedAtUtc: '2026-09-25T00:00:00Z',
      effectiveAtUtc: null,
      chargeAmountCents: 4900,
      chargeCurrency: 'USD',
      checkoutUrl: 'https://pay/resume',
    };
    const pendingDowngrade = {
      kind: 'Downgrade' as const,
      id: 'r2',
      fromPlanCode: 'pro',
      toPlanCode: 'starter',
      toBillingCycle: null,
      status: 'Scheduled',
      requestedAtUtc: '2026-09-25T00:00:00Z',
      effectiveAtUtc: '2026-10-01T00:00:00Z',
      chargeAmountCents: null,
      chargeCurrency: null,
      // Un downgrade no abre cobro, así que no hay checkoutUrl.
      checkoutUrl: null,
    };
    function withPending(p: typeof pendingUpgrade | typeof pendingDowngrade): AccountSubscription {
      return { ...subscription(), pendingPlanChange: p };
    }

    it('muestra Cancel upgrade cuando hay un upgrade AwaitingPayment', () => {
      const { page } = create({ get: vi.fn(() => of(withPending(pendingUpgrade))) });

      expect(page.textContent).toContain('Cancel upgrade');
    });

    it('un downgrade no ofrece Cancel upgrade (tiene su propio undo)', () => {
      const { page } = create({ get: vi.fn(() => of(withPending(pendingDowngrade))) });

      expect(page.textContent).not.toContain('Cancel upgrade');
    });

    it('si el usuario cierra el confirm, no se llama al endpoint', () => {
      // Antes esto se resolvía con `window.confirm`; ahora el componente abre un ConfirmDialog y
      // la confirmación real la dispara `cancelUpgrade()`. Si el usuario descarta el modal, el
      // endpoint no se toca.
      const cancelPendingUpgrade = vi.fn(() => of({ alreadyCancelled: false, intentId: 'r1' }));
      const { component } = create({
        get: vi.fn(() => of(withPending(pendingUpgrade))),
        cancelPendingUpgrade,
      });

      component.openCancelUpgradeConfirm();
      component.dismissCancelUpgradeConfirm();

      expect(cancelPendingUpgrade).not.toHaveBeenCalled();
      expect(component.upgradeCancelNotice()).toBeNull();
    });

    it('cancelar llama al endpoint, muestra el toast y recarga', () => {
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
      const cancelPendingUpgrade = vi.fn(() => of({ alreadyCancelled: false, intentId: 'r1' }));
      const get = vi.fn(() => of(withPending(pendingUpgrade)));
      const { component } = create({ get, cancelPendingUpgrade });

      component.cancelUpgrade();

      expect(cancelPendingUpgrade).toHaveBeenCalledOnce();
      expect(component.upgradeCancelNotice()).toEqual({ kind: 'ok' });
      expect(get).toHaveBeenCalledTimes(2); // recarga para reflejar el cierre del intent
      confirmSpy.mockRestore();
    });

    it('si el intent ya estaba cerrado, mensaje idempotente', () => {
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
      const { component } = create({
        get: vi.fn(() => of(withPending(pendingUpgrade))),
        cancelPendingUpgrade: vi.fn(() => of({ alreadyCancelled: true, intentId: 'r1' })),
      });

      component.cancelUpgrade();

      expect(component.upgradeCancelNotice()).toEqual({ kind: 'already' });
      confirmSpy.mockRestore();
    });

    it('fallo del service → toast de error y vuelve a habilitar el botón', () => {
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
      const { component } = create({
        get: vi.fn(() => of(withPending(pendingUpgrade))),
        cancelPendingUpgrade: vi.fn(() => throwError(() => new HttpErrorResponse({ status: 500 }))),
      });

      component.cancelUpgrade();

      expect(component.upgradeCancelNotice()).toEqual({ kind: 'error' });
      expect(component.cancellingUpgrade()).toBe(false);
      confirmSpy.mockRestore();
    });
  });

  it('con algo del plan en pausa por TaxOffix lo avisa en la pantalla del plan', () => {
    const paused = { ...subscription(), pausedCapabilities: [{ key: 'access.crm_mobile', nameEn: 'CRM mobile app', nameEs: 'App móvil del CRM' }] };

    const { page } = create({ get: vi.fn(() => of(paused)) });

    expect(page.querySelector('[data-paused-notice]')?.textContent).toContain('Paused by TaxOffix: CRM mobile app');
  });
});
