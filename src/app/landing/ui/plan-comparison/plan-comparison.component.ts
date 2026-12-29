import { Component, computed, inject } from '@angular/core';
import { TranslationStore } from '@core/i18n/translation.store';
import { PlanCatalogStore } from '@core/plans/plan-catalog.store';
import type { PlanCapability, PlanResponse } from '@core/plans/plans.models';

interface ComparisonRow {
  key: string;
  name: string;
  /** Un valor por plan, en el orden de `plans()`. */
  values: string[];
}

/**
 * Límites y accesos por plan desde `capabilities[]` de `GET /plans` (nombres en/es de la API). Un plan = lista;
 * varios = tabla. Con un backend anterior sin `capabilities` no se pinta nada.
 */
@Component({
  selector: 'app-plan-comparison',
  templateUrl: './plan-comparison.component.html',
})
export class PlanComparisonComponent {
  private readonly catalog = inject(PlanCatalogStore);
  private readonly translation = inject(TranslationStore);
  protected readonly t = this.translation.c;

  protected readonly plans = computed(() => this.catalog.plans().filter((plan) => (plan.capabilities?.length ?? 0) > 0));

  protected readonly rows = computed<ComparisonRow[]>(() => {
    const plans = this.plans();
    const keys: string[] = [];
    for (const plan of plans) {
      for (const capability of plan.capabilities ?? []) {
        if (!keys.includes(capability.key)) keys.push(capability.key);
      }
    }
    return keys.map((key) => ({
      key,
      name: this.nameOf(plans, key),
      values: plans.map((plan) => this.valueText(plan.capabilities?.find((c) => c.key === key))),
    }));
  });

  constructor() {
    this.catalog.load();
  }

  private nameOf(plans: PlanResponse[], key: string): string {
    const lang = this.translation.lang();
    for (const plan of plans) {
      const labels = plan.capabilities?.find((c) => c.key === key)?.labels;
      const name = labels ? (lang === 'en' ? labels.en?.name : labels.es?.name) : null;
      if (name?.trim()) return name;
    }
    return key;
  }

  private valueText(capability: PlanCapability | undefined): string {
    const copy = this.t().comparison;
    if (!capability) return copy.notIncluded;
    const value = capability.value;
    if (capability.paused && value.state !== 'Disabled') return copy.comingSoon;
    switch (value.state) {
      case 'Unlimited':
        return copy.unlimited;
      case 'Enabled':
        return copy.included;
      case 'Disabled':
        return copy.notIncluded;
      case 'Limited':
        return value.limit == null ? copy.notIncluded : new Intl.NumberFormat(this.translation.lang()).format(value.limit);
      default:
        return value.text ?? '';
    }
  }
}
