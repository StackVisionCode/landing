import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PlansService } from '@core/plans/plans.service';
import { TranslationStore } from '@core/i18n/translation.store';
import type { PlanCapability, PlanResponse } from '@core/plans/plans.models';
import { PlanComparisonComponent } from './plan-comparison.component';

function capability(key: string, value: PlanCapability['value'], en: string, es: string): PlanCapability {
  return {
    key,
    kind: 'Quota',
    unit: null,
    period: 'SubscriptionMonth',
    value,
    labels: { en: { name: en, description: '' }, es: { name: es, description: '' } },
  };
}

function plan(code: string, rank: number, capabilities?: PlanCapability[]): PlanResponse {
  return { code, name: code.toUpperCase(), rank, enabledModules: [], capabilities } as unknown as PlanResponse;
}

const SIGNATURES = (value: PlanCapability['value']) =>
  capability('signature.requests_per_period', value, 'E-signature requests', 'Solicitudes de firma');
const DRIVE = (value: PlanCapability['value']) => capability('feature.external_drive', value, 'External Drive', 'Nube externa');

describe('PlanComparisonComponent', () => {
  function create(plans: PlanResponse[]) {
    TestBed.configureTestingModule({
      imports: [PlanComparisonComponent],
      providers: [{ provide: PlansService, useValue: { getPlans: () => of(plans) } }],
    });
    const fixture = TestBed.createComponent(PlanComparisonComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const text = () => {
      fixture.detectChanges();
      return (page.textContent ?? '').replace(/\s+/g, ' ');
    };
    return { page, text };
  }

  afterEach(() => {
    TestBed.inject(TranslationStore).setLang('en');
    TestBed.resetTestingModule();
  });

  it('with one plan lists its limits and accesses', () => {
    const { page, text } = create([
      plan('enterprise', 3, [
        SIGNATURES({ state: 'Unlimited', limit: null, text: null }),
        DRIVE({ state: 'Enabled', limit: null, text: null }),
      ]),
    ]);

    expect(page.querySelector('table')).toBeNull();
    expect(text()).toContain('E-signature requests');
    expect(text()).toContain('Unlimited');
    expect(text()).toContain('External Drive');
  });

  it('with several plans shows a table with a column per plan', () => {
    const { page, text } = create([
      plan('pro', 2, [SIGNATURES({ state: 'Limited', limit: 250, text: null }), DRIVE({ state: 'Disabled', limit: null, text: null })]),
      plan('enterprise', 3, [SIGNATURES({ state: 'Unlimited', limit: null, text: null }), DRIVE({ state: 'Enabled', limit: null, text: null })]),
    ]);

    expect(page.querySelectorAll('table thead th[scope="col"]').length).toBe(3);
    expect(text()).toContain('250');
    expect(text()).toContain('Not included');
  });

  it('something the plan gives but TaxOffix paused is coming soon, never included', () => {
    const drive = { ...DRIVE({ state: 'Enabled', limit: null, text: null }), paused: true };
    const { text } = create([plan('enterprise', 3, [drive])]);

    expect(text()).toContain('Coming soon');
    expect(text()).not.toContain('Included');
  });

  it('shows the names in Spanish when the language changes', () => {
    const { text } = create([plan('enterprise', 3, [SIGNATURES({ state: 'Limited', limit: 50, text: null })])]);

    TestBed.inject(TranslationStore).setLang('es');

    expect(text()).toContain('Solicitudes de firma');
  });

  it('an older backend without capabilities shows nothing', () => {
    const { page } = create([plan('enterprise', 3)]);

    expect(page.querySelector('#compare')).toBeNull();
  });
});
