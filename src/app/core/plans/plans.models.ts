/**
 * Forma real de `GET {apiUrl}/plans` (Subscription.Api, PlansController) —
 * catálogo público para la landing, anónimo, cacheado 60 s en el backend.
 * Confirmado contra producción: no incluye plan gratuito, solo starter/pro/
 * enterprise.
 */
export interface PlanResponse {
  id: string;
  code: string;
  name: string;
  description: string;
  tier: string;
  monthlyPriceUsd: number;
  supportedBillingCycles: string[];
  /** Solo trae los ciclos que el plan vende; un ciclo sin precio no está. */
  pricesUsdByCycle: Partial<Record<string, number>>;
  maxUsers: number;
  maxPendingInvitations: number;
  storageQuotaBytes: number;
  enabledModules: string[];
  /** Orden de venta que fija el backend (menor = más básico). */
  rank: number;
  /** El plan que se destaca en la grilla; lo decide el backend. */
  isFeatured: boolean;
  /** Campos aditivos (F10): pueden faltar con un backend anterior. */
  labels?: CatalogLabels | null;
  modules?: PlanModule[] | null;
  capabilities?: PlanCapability[] | null;
}

/** Nombre y descripción en un idioma, servidos por la API. */
export interface CatalogLabel {
  name: string;
  description: string;
}

export interface CatalogLabels {
  en: CatalogLabel;
  es: CatalogLabel;
}

export interface PlanModule {
  code: string;
  labels?: CatalogLabels | null;
}

/** Valor de una capacidad: ilimitado nunca viaja como número. */
export interface PlanCapabilityValue {
  state: 'Enabled' | 'Disabled' | 'Limited' | 'Unlimited' | 'Text' | string;
  limit: number | null;
  text: string | null;
}

export interface PlanCapability {
  key: string;
  kind: string;
  unit: string | null;
  period: string | null;
  value: PlanCapabilityValue;
  labels?: CatalogLabels | null;
  /** El plan la da, pero TaxOffix la tiene en pausa: no se promete como incluida. */
  paused?: boolean;
}
