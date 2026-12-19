import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AccountSubscription, TenantLimits } from '@core/account/account-subscription.models';
import { AccountSubscriptionService } from '@core/account/account-subscription.service';
import { AccountSessionStore } from '@core/auth/account-session.store';
import { PlansService } from '@core/plans/plans.service';
import { AccountOverviewComponent } from './account-overview.component';

const me = {
  id: 'u1',
  name: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  actorType: 'TenantAdmin',
  tenant: { id: 't1', name: 'CoreTaxPro', subDomain: 'coretaxpro' },
  roles: [],
  permissions: ['billing.view'],
};

function subscription(overrides: Partial<AccountSubscription> = {}): AccountSubscription {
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
    seats: { includedInPlan: 5, purchased: 5, total: 10 },
    addOns: [],
    openSeatCheckout: null,
    openAddOnCheckouts: null,
    ...overrides,
  };
}

const limits: TenantLimits = {
  planCode: 'pro',
  maxUsers: 10,
  activeUsers: 7,
  pendingInvitations: 0,
  availableSeats: 3,
};

function downgrade(): NonNullable<AccountSubscription['pendingPlanChange']> {
  return {
    kind: 'Downgrade',
    id: 'p1',
    fromPlanCode: 'pro',
    toPlanCode: 'starter',
    toBillingCycle: null,
    status: 'Scheduled',
    requestedAtUtc: '2026-09-10T00:00:00Z',
    effectiveAtUtc: '2026-10-01T00:00:00Z',
    chargeAmountCents: null,
    chargeCurrency: null,
    checkoutUrl: null,
  };
}

describe('AccountOverviewComponent', () => {
  function create(
    data: AccountSubscription | null,
    limitsResult: unknown = of(limits),
    overrides: object = {},
  ) {
    const api = {
      get: vi.fn(() => (data ? of(data) : throwError(() => new Error('boom')))),
      limits: vi.fn(() => limitsResult),
      payments: vi.fn(() => of({ items: [], totalCount: 0 })),
      cancelPendingPlanChange: vi.fn(() => of(void 0)),
      ...overrides,
    };
    TestBed.configureTestingModule({
      imports: [AccountOverviewComponent],
      providers: [
        provideRouter([]),
        { provide: AccountSubscriptionService, useValue: api },
        { provide: AccountSessionStore, useValue: { me: signal(me) } },
        { provide: PlansService, useValue: { getPlans: () => of([]) } },
      ],
    });
    const fixture = TestBed.createComponent(AccountOverviewComponent);
    fixture.detectChanges();
    return {
      fixture,
      component: fixture.componentInstance,
      page: fixture.nativeElement as HTMLElement,
      api,
    };
  }

  afterEach(() => TestBed.resetTestingModule());

  it('muestra el plan contratado con su precio y la próxima fecha de cobro', () => {
    const { page, component } = create(subscription());

    expect(page.textContent).toContain('Pro');
    expect(component.priceLabel()).toContain('49');
    expect(component.nextDateLabel()).toContain('2026');
    expect(component.statusTone()).toBe('ok');
  });

  it('con un asiento a medio pagar, gestionar el plan deja de ser la acción principal', () => {
    const { component } = create(
      subscription({
        openSeatCheckout: {
          intentId: 'i1',
          seatType: 'Standard',
          quantity: 1,
          totalCents: 1900,
          currency: 'USD',
          checkoutUrl: 'https://pay/x',
          expiresAtUtc: '2026-09-20T00:00:00Z',
        },
      }),
    );

    expect(component.paymentComesFirst()).toBe(true);
    TestBed.resetTestingModule();
    expect(create(subscription()).component.paymentComesFirst()).toBe(false);
  });

  it('un complemento bloqueado no se anuncia como disponible', () => {
    const blocked = { eligibility: 'Blocked' } as AccountSubscription['addOns'][number];

    expect(create(subscription()).component.addOnStatusLabel(blocked)).toBe('Blocked');
  });

  it('muestra los últimos cobros como atajo al historial', () => {
    const payments = of({
      items: [
        {
          id: 'pay1',
          status: 'Succeeded',
          type: 'SubscriptionRenewal',
          amountCents: 4900,
          currency: 'USD',
          refundedAmountCents: 0,
          providerCode: 'stripe',
          paidAtUtc: '2026-09-01T00:00:00Z',
          createdAtUtc: '2026-09-01T00:00:00Z',
          hasReceipt: true,
          canRetry: false,
        },
      ],
      totalCount: 1,
    });
    const { component, page } = create(subscription(), of(limits), { payments: vi.fn(() => payments) });

    expect(component.recentPayments().length).toBe(1);
    expect(component.paymentAmount(component.recentPayments()[0])).toContain('49');
    expect(page.querySelector('a[href="/account/billing"]')).not.toBeNull();
  });

  it('sigue sirviendo el resumen si el historial de cobros no responde', () => {
    const { component, page } = create(subscription(), of(limits), {
      payments: vi.fn(() => throwError(() => new Error('boom'))),
    });

    expect(component.failed()).toBe(false);
    expect(component.recentPayments()).toEqual([]);
    expect(page.textContent).toContain('Pro');
  });

  it('compone los asientos usados con el dato de Auth', () => {
    const { component, page } = create(subscription());

    expect(component.seatsLabel()).toBe('7 of 10 seats used');
    expect(component.seatsPercent()).toBe(70);
    expect(page.textContent).toContain('5 included in your plan · 5 purchased');
  });

  it('con un solo asiento lo dice en singular', () => {
    const one = subscription({ seats: { includedInPlan: 1, purchased: 0, total: 1 } });
    expect(create(one, throwError(() => new Error('forbidden'))).component.seatsLabel()).toBe('1 seat');
    TestBed.resetTestingModule();
    expect(create(one, of({ ...limits, activeUsers: 1 })).component.seatsLabel()).toBe('1 of 1 seat used');
  });

  // Los asientos usados son de Auth: si no responde, la pantalla sigue mostrando el resto.
  it('sin el dato de Auth muestra el total sin el "usados"', () => {
    const { component } = create(
      subscription(),
      throwError(() => new Error('forbidden')),
    );

    expect(component.seatsLabel()).toBe('10 seats');
    expect(component.seatsPercent()).toBeNull();
  });

  it('en prueba avisa cuándo termina, no cuándo se cobra', () => {
    const data = subscription();
    data.plan.status = 'Trialing';
    data.period.trialEndsAtUtc = '2026-09-30T00:00:00Z';

    const { component } = create(data);

    expect(component.statusLabel()).toBe('Trial');
    expect(component.nextDateLabel()).toContain('Trial ends on');
  });

  it('con el acceso bloqueado lo dice y marca el estado en rojo', () => {
    const data = subscription();
    data.plan.status = 'Suspended';
    data.plan.billingAccessBlocked = true;

    const { component, page } = create(data);

    expect(component.statusTone()).toBe('danger');
    expect(page.textContent).toContain('paused until the subscription is up to date');
  });

  it('anuncia el downgrade agendado con su fecha', () => {
    const data = subscription({
      pendingPlanChange: {
        kind: 'Downgrade',
        id: 'p1',
        fromPlanCode: 'pro',
        toPlanCode: 'starter',
        toBillingCycle: null,
        status: 'Scheduled',
        requestedAtUtc: '2026-09-10T00:00:00Z',
        effectiveAtUtc: '2026-10-01T00:00:00Z',
        chargeAmountCents: null,
        chargeCurrency: null,
        checkoutUrl: null,
      },
    });

    const { component } = create(data);

    expect(component.pendingLabel()).toContain('changes to starter');
  });

  it('el downgrade agendado se puede deshacer y el upgrade no', () => {
    const scheduled = create(subscription({ pendingPlanChange: downgrade() }));
    expect(scheduled.component.canUndoPending()).toBe(true);
    expect(scheduled.page.textContent ?? '').toContain('Undo');

    TestBed.resetTestingModule();
    const awaiting = create(
      subscription({
        pendingPlanChange: {
          ...downgrade(),
          kind: 'Upgrade',
          status: 'AwaitingPayment',
          effectiveAtUtc: null,
        },
      }),
    );
    expect(awaiting.component.canUndoPending()).toBe(false);
  });

  it('deshacer cancela el cambio y vuelve a leer la suscripción', () => {
    const { component, api } = create(subscription({ pendingPlanChange: downgrade() }));

    component.undoPendingChange();

    expect(api.cancelPendingPlanChange).toHaveBeenCalled();
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  // Si el downgrade ya no está, no es un error del usuario: se le dice y se refresca.
  it('si ya no hay nada que deshacer lo explica', () => {
    const gone = new HttpErrorResponse({
      status: 404,
      error: { code: 'PendingDowngrade.NotFound' },
    });
    const { component } = create(subscription({ pendingPlanChange: downgrade() }), of(limits), {
      cancelPendingPlanChange: vi.fn(() => throwError(() => gone)),
    });

    component.undoPendingChange();

    expect(component.undoError()).toBe('There is no scheduled change to undo any more.');
  });

  // Aceptación de la fase: un módulo que el plan ya trae se ve como incluido, no como algo que comprar.
  it('marca como incluido el add-on que el plan ya cubre y con precio el que no', () => {
    const data = subscription({
      addOns: [
        {
          code: 'email.addon',
          name: 'Email',
          modules: ['email'],
          description: '',
          category: 'module',
          eligibility: 'Included',
          unitAmountCents: 2900,
          currency: 'USD',
          tenantAddOnId: null,
          currentPeriodEndUtc: null,
          autoRenew: null,
          activeQuantity: 0,
          canStack: false,
        },
        {
          code: 'sms.addon',
          name: 'SMS',
          modules: ['sms'],
          description: '',
          category: 'module',
          eligibility: 'Available',
          unitAmountCents: 1500,
          currency: 'USD',
          tenantAddOnId: null,
          currentPeriodEndUtc: null,
          autoRenew: null,
          activeQuantity: 0,
          canStack: false,
        },
      ],
    });

    const { component, page } = create(data);

    expect(component.addOnStatusLabel(data.addOns[0])).toBe('Included in your plan');
    expect(component.addOnDetail(data.addOns[0])).toBe(''); // incluido: no se le pone precio de compra
    expect(component.addOnDetail(data.addOns[1])).toContain('15');
    expect(page.textContent).toContain('Included in your plan');
  });

  it('si la suscripción no carga, ofrece reintentar', () => {
    const { component, page, api } = create(null);

    expect(component.failed()).toBe(true);
    expect(page.textContent).toContain('Try again');

    component.load();
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  describe('pausa de TaxOffix', () => {
    it('un complemento en pausa se marca "Paused by TaxOffix" y sin precio', () => {
      const paused: AccountSubscription['addOns'][number] = {
        code: 'crm-mobile.addon',
        name: 'CRM mobile',
        modules: [],
        description: '',
        category: 'feature',
        eligibility: 'Paused',
        unitAmountCents: 900,
        currency: 'USD',
        tenantAddOnId: 'ta1',
        currentPeriodEndUtc: '2026-12-20T00:00:00Z',
        autoRenew: true,
        activeQuantity: 0,
        canStack: false,
        pausedAtUtc: '2026-12-01T00:00:00Z',
      };
      const { component, page } = create(subscription({ addOns: [paused] }));

      expect(component.addOnStatusLabel(paused)).toBe('Paused by TaxOffix');
      expect(component.addOnDetail(paused)).toBe('');
      expect(page.textContent).toContain('Paused by TaxOffix');
    });

    it('con algo del plan en pausa avisa qué es, que vuelve solo y que el precio no cambia', () => {
      const { page } = create(
        subscription({
          pausedCapabilities: [{ key: 'access.crm_mobile', nameEn: 'CRM mobile app', nameEs: 'App móvil del CRM' }],
        }),
      );

      const notice = page.querySelector('[data-paused-notice]')?.textContent ?? '';
      expect(notice).toContain('Paused by TaxOffix: CRM mobile app');
      expect(notice).toContain('price does not change');
    });

    it('sin nada en pausa no hay aviso', () => {
      const { page } = create(subscription());

      expect(page.querySelector('[data-paused-notice]')).toBeNull();
    });
  });
});
