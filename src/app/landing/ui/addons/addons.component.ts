import { CUSTOM_ELEMENTS_SCHEMA, Component, computed, inject } from '@angular/core';
import { TranslationStore } from '@core/i18n/translation.store';
import { AddOnCatalogStore } from '@core/plans/addon-catalog.store';
import { BillingCycleStore } from '@core/plans/billing-cycle.store';
import { PlanCatalogStore } from '@core/plans/plan-catalog.store';
import { moduleLabel, MODULE_LABELS } from '@core/plans/module-labels';
import { formatUsd } from '@core/plans/plan-pricing';
import type { PublicAddOn } from '@core/plans/addons.models';

type GroupKey = 'groupModule' | 'groupFeature' | 'groupQuota' | 'groupOther';

const GROUPS: readonly { category: string | null; key: GroupKey }[] = [
  { category: 'module', key: 'groupModule' },
  { category: 'feature', key: 'groupFeature' },
  { category: 'quota', key: 'groupQuota' },
  { category: null, key: 'groupOther' },
];

/**
 * Add-ons públicos (`GET /addons/public`) debajo de la grilla de precios. Nombres y descripciones los manda la
 * API en/es (sin diccionario propio); el ciclo es el mismo de la grilla. Sin nada a la venta, la sección no se pinta.
 */
@Component({
  selector: 'app-addons',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './addons.component.html',
})
export class AddOnsComponent {
  private readonly catalog = inject(AddOnCatalogStore);
  private readonly plans = inject(PlanCatalogStore);
  private readonly translation = inject(TranslationStore);
  protected readonly t = this.translation.c;
  protected readonly isAnnual = inject(BillingCycleStore).isAnnual;

  protected readonly addOns = this.catalog.addOns;
  protected readonly hasError = this.catalog.hasError;

  protected readonly groups = computed(() => {
    const known = GROUPS.filter((g) => g.category).map((g) => g.category);
    return GROUPS.map((group) => ({
      key: group.key,
      items: this.addOns().filter((addOn) =>
        group.category ? addOn.category === group.category : !known.includes(addOn.category),
      ),
    })).filter((group) => group.items.length > 0);
  });

  constructor() {
    this.catalog.load();
    this.plans.load();
  }

  retry(): void {
    this.catalog.load(true);
  }

  name(addOn: PublicAddOn): string {
    return this.label(addOn).name;
  }

  description(addOn: PublicAddOn): string {
    return this.label(addOn).description;
  }

  /** Precio del ciclo elegido; si el add-on no vende ese ciclo, el mensual. */
  price(addOn: PublicAddOn): { amount: string; yearly: boolean } | null {
    const yearly = this.isAnnual() && addOn.yearlyUsd != null;
    const amount = yearly ? addOn.yearlyUsd : addOn.monthlyUsd;
    return amount == null ? null : { amount: formatUsd(amount), yearly };
  }

  includedIn(addOn: PublicAddOn): string | null {
    return addOn.includedIn?.length ? this.t().addons.includedIn(this.planNames(addOn.includedIn)) : null;
  }

  availableOn(addOn: PublicAddOn): string | null {
    return addOn.purchasableOn?.length ? this.t().addons.availableOn(this.planNames(addOn.purchasableOn)) : null;
  }

  /** La parte en pausa por TaxOffix, por nombre ("Coming soon"); nunca la clave cruda. */
  comingSoon(addOn: PublicAddOn): string | null {
    const keys = addOn.comingSoonKeys ?? [];
    if (keys.length === 0) return null;
    // Lo que no tiene nombre conocido no se nombra; sin ningún nombre, el texto general.
    const names = keys.map((key) => this.capabilityName(key)).filter((name): name is string => !!name);
    return names.length ? this.t().addons.comingSoon(names.join(', ')) : this.t().addons.comingSoonGeneric;
  }

  private capabilityName(key: string): string | null {
    const lang = this.translation.lang();
    const labels = this.plans.labelsOf(key);
    if (labels) return (lang === 'en' ? labels.en : labels.es).name;
    const module = key.startsWith('module.') ? key.slice('module.'.length) : null;
    return module && MODULE_LABELS[module] ? moduleLabel(module, lang) : null;
  }

  private planNames(codes: string[]): string {
    return codes.map((code) => this.plans.nameOf(code)).join(', ');
  }

  private label(addOn: PublicAddOn): { name: string; description: string } {
    const labels = addOn.labels;
    const text = labels ? (this.translation.lang() === 'en' ? labels.en : labels.es) : null;
    return { name: text?.name ?? addOn.code, description: text?.description ?? '' };
  }
}
