import type { CatalogLabels } from './plans.models';

/** Lo que concede un add-on por unidad (`amount` viaja como texto). */
export interface AddOnGrant {
  key: string;
  valueType: string;
  amount: string;
  mergeStrategy: string;
}

/**
 * `GET /addons/public`: lista cerrada de campos. Solo add-ons publicados, con precio y comprables sobre algún plan
 * a la venta; `[]` si no queda ninguno.
 */
export interface PublicAddOn {
  code: string;
  category: string;
  labels: CatalogLabels;
  monthlyUsd: number | null;
  yearlyUsd: number | null;
  allowsQuantity: boolean;
  mutexGroup: string | null;
  grants: AddOnGrant[];
  purchasableOn: string[];
  includedIn: string[];
  /** Lo que da y TaxOffix tiene en pausa: se muestra "Coming soon". */
  comingSoonKeys?: string[] | null;
}
