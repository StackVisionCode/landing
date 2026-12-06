import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { PlansService } from '@core/plans/plans.service';
import { TranslationStore } from '@core/i18n/translation.store';
import { BillingCycleStore } from '@core/plans/billing-cycle.store';
import type { PublicAddOn } from '@core/plans/addons.models';
import type { PlanResponse } from '@core/plans/plans.models';
import { AddOnsComponent } from './addons.component';

function addOn(code: string, overrides: Partial<PublicAddOn> = {}): PublicAddOn {
  return {
    code,
    category: 'quota',
    labels: {
      en: { name: `${code} en`, description: `${code} description` },
      es: { name: `${code} es`, description: `${code} descripción` },
    },
    monthlyUsd: 10,
    yearlyUsd: 100,
    allowsQuantity: false,
    mutexGroup: null,
    grants: [],
    purchasableOn: ['pro'],
    includedIn: [],
    ...overrides,
  };
}

const PLANS = [
  { code: 'pro', name: 'Pro', rank: 1 },
  { code: 'enterprise', name: 'Enterprise', rank: 2 },
] as unknown as PlanResponse[];

describe('AddOnsComponent', () => {
  function create(getPublicAddOns: () => unknown) {
    TestBed.configureTestingModule({
      imports: [AddOnsComponent],
      providers: [{ provide: PlansService, useValue: { getPublicAddOns, getPlans: () => of(PLANS) } }],
    });
    const fixture = TestBed.createComponent(AddOnsComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const text = () => {
      fixture.detectChanges();
      return (page.textContent ?? '').replace(/\s+/g, ' ');
    };
    return { fixture, page, text };
  }

  afterEach(() => {
    TestBed.inject(TranslationStore).setLang('en');
    TestBed.resetTestingModule();
  });

  it('shows each add-on with the name and description the API sends, in the active language', () => {
    const { text } = create(() => of([addOn('addon.signature.requests_50', { allowsQuantity: true })]));

    expect(text()).toContain('addon.signature.requests_50 en');
    expect(text()).toContain('addon.signature.requests_50 description');
    expect(text()).toContain('$10');
    expect(text()).toContain('Available on Pro');
    expect(text()).toContain('Buy as many as you need');

    TestBed.inject(TranslationStore).setLang('es');
    expect(text()).toContain('addon.signature.requests_50 es');
  });

  it('says which plans already include it', () => {
    const { text } = create(() => of([addOn('addon.external_drive', { includedIn: ['enterprise'] })]));

    expect(text()).toContain('Included in Enterprise');
  });

  it('follows the shared billing cycle', () => {
    const { text } = create(() => of([addOn('a')]));

    TestBed.inject(BillingCycleStore).setAnnual(true);

    expect(text()).toContain('$100');
  });

  it('groups add-ons by category', () => {
    const { page } = create(() => of([addOn('a', { category: 'module' }), addOn('b', { category: 'feature' }), addOn('c')]));

    expect(page.querySelectorAll('[data-addon-group]').length).toBe(3);
  });

  it('with nothing for sale the section is hidden', () => {
    const { page } = create(() => of([]));

    expect(page.querySelector('#addons')).toBeNull();
  });

  it('a failure shows a retry', () => {
    let fail = true;
    const { page, text, fixture } = create(() => (fail ? throwError(() => new Error('down')) : of([addOn('a')])));

    expect(text()).toContain('We could not load the add-ons.');
    fail = false;
    (page.querySelector('[data-addons-retry]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(text()).toContain('a en');
  });

  it('marks the paused part of a bundle as "Coming soon", by name and never by key', () => {
    const plans = [
      {
        code: 'pro',
        name: 'Pro',
        rank: 1,
        capabilities: [
          {
            key: 'access.crm_mobile',
            kind: 'Boolean',
            unit: null,
            period: null,
            value: { state: 'Enabled', limit: null, text: null },
            labels: { en: { name: 'CRM mobile app', description: '' }, es: { name: 'App móvil del CRM', description: '' } },
          },
        ],
      },
    ] as unknown as PlanResponse[];
    TestBed.configureTestingModule({
      imports: [AddOnsComponent],
      providers: [
        {
          provide: PlansService,
          useValue: {
            getPublicAddOns: () => of([addOn('addon.mobile_bundle', { comingSoonKeys: ['access.crm_mobile', 'some.unknown_key'] })]),
            getPlans: () => of(plans),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(AddOnsComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('[data-coming-soon]')?.textContent).toContain('Coming soon: CRM mobile app');
    expect(page.textContent).not.toContain('some.unknown_key');
  });
});
