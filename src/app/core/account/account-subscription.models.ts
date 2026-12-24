import type { AddOnGrant } from '@core/plans/addons.models';
import type { CatalogLabels } from '@core/plans/plans.models';

/** Contratos de `GET /subscriptions/me/account` y `GET /auth/tenants/limits`. Los montos vienen en centavos. */

/** El plan tal como se contrató, no el del catálogo de hoy. */
export interface AccountPlan {
  code: string;
  name: string;
  status: string;
  billingCycle: string;
  currentCyclePriceCents: number;
  currency: string;
  enabledModules: string[];
  billingAccessBlocked: boolean;
  /** Rango de venta del plan contratado, aunque ya no esté a la venta. */
  rank: number;
  /** Ciclos con precio en la edición contratada; solo a estos se puede pasar. */
  billingCycles?: string[];
}

export interface AccountPeriod {
  currentPeriodStartUtc: string;
  currentPeriodEndUtc: string;
  nextRenewalAtUtc: string | null;
  trialEndsAtUtc: string | null;
  /** Cancelación programada: el acceso llega hasta `currentPeriodEndUtc` y se puede deshacer. */
  cancelAtPeriodEnd: boolean;
  cancelledAtUtc: string | null;
}

/** Cambio de plan pedido y todavía sin aplicar. `Upgrade` cobra; `Downgrade` entra al renovar. */
export interface AccountPendingPlanChange {
  kind: 'Upgrade' | 'Downgrade';
  id: string;
  fromPlanCode: string;
  toPlanCode: string;
  toBillingCycle: string | null;
  status: string;
  requestedAtUtc: string;
  effectiveAtUtc: string | null;
  chargeAmountCents: number | null;
  chargeCurrency: string | null;
  /** Solo en un upgrade que se está cobrando por redirect y cuya sesión sigue viva: se puede retomar. */
  checkoutUrl: string | null;
}

export interface AccountSeats {
  includedInPlan: number;
  purchased: number;
  total: number;
}

/** `Paused`: TaxOffix pausó lo que da; no se cobra y la fecha se corre al volver. */
export type AddOnEligibility = 'Included' | 'Active' | 'Available' | 'Blocked' | 'Paused';

/** Por qué un add-on está `Blocked`; null o ausente con un backend anterior. */
export type AddOnBlockedReason = 'MutexGroup' | 'MissingPrerequisite' | 'SubscriptionStatus';

export interface AccountAddOn {
  code: string;
  /** Nombre del catálogo, en la base y solo en español. Para MOSTRAR se usa `modules` + `MODULE_LABELS`. */
  name: string;
  /** Los `module.*` que habilita. Es lo que permite nombrarlo con el mismo diccionario que Plan. */
  modules: string[];
  description: string;
  category: string;
  eligibility: AddOnEligibility;
  unitAmountCents: number | null;
  currency: string | null;
  tenantAddOnId: string | null;
  currentPeriodEndUtc: string | null;
  autoRenew: boolean | null;
  /** Cuántas instancias activas tiene el tenant de este SKU (storage packs son apilables). */
  activeQuantity: number;
  /** Si el tenant puede comprar OTRA instancia del mismo SKU estando ya activo. */
  canStack: boolean;
  /** F9/F10 (aditivos): lo que concede por unidad y sus textos en/es. */
  grants?: AddOnGrant[] | null;
  labels?: CatalogLabels | null;
  /** Solo con `eligibility === 'Blocked'`. */
  blockedReason?: AddOnBlockedReason | null;
  /** Con `MissingPrerequisite`: la clave que falta (`module.email`, `communication.recording_enabled`…). */
  missingKey?: string | null;
  /** Desde cuándo está en pausa por TaxOffix (solo con `Paused`). */
  pausedAtUtc?: string | null;
  /** Lo que da y está en pausa: se marca "Coming soon". */
  comingSoonKeys?: string[] | null;
}

/** Algo del plan que TaxOffix pausó (p. ej. la app del CRM en Enterprise), con su nombre en/es. */
export interface AccountPausedCapability {
  key: string;
  nameEn: string;
  nameEs: string;
}

/** `GET /addons/quote`: lo que cobraría hoy la compra (prorrateo y descuento del servidor). */
export interface AddOnQuote {
  addOnCode: string;
  name: string;
  quantity: number;
  grossTotalCents: number;
  discountCents: number | null;
  netTotalCents: number;
  currency: string;
  discountPercentBasisPoints: number | null;
  discountAmountCents: number | null;
}

/** Qué cambia con un cambio de plan; `blocking` = no se puede confirmar hasta liberar. */
export interface PlanChangeConsequence {
  type: 'module_removed' | 'feature_removed' | 'limit_reduced' | 'over_capacity' | string;
  key: string;
  from: string | null;
  to: string | null;
  used: number | null;
  blocking: boolean;
}

/** `GET /entitlements/catalog`: nombres en/es de cada clave. */
export interface EntitlementCatalogEntry {
  key: string;
  labels: CatalogLabels;
}

/** Respuesta de los endpoints de cancelación de intents pending. Idempotente: ya cerrada → `alreadyCancelled: true`. */
export interface CancelCheckoutResponse {
  alreadyCancelled: boolean;
  intentId: string;
}

/** Compra de asientos a medias que todavía se puede pagar: mientras exista, no se abre otra. */
export interface AccountOpenSeatCheckout {
  intentId: string;
  seatType: string;
  quantity: number;
  totalCents: number;
  currency: string;
  checkoutUrl: string;
  expiresAtUtc: string;
  /** Con qué proveedor se abrió (Stripe | PayPal); null en las de antes. */
  checkoutProvider?: string | null;
}

/**
 * Compra de un add-on a medias y todavía pagable. A diferencia de los asientos puede haber varias a la vez
 * (una por `addOnCode`): el sessionStorage no basta cuando el navegador se cerró entre redirect y retorno,
 * así que el snapshot entrega todas y la pantalla pinta una tarjeta por cada una.
 */
export interface AccountOpenAddOnCheckout {
  intentId: string;
  addOnCode: string;
  /** Nombre del catálogo para rotular la tarjeta. Fallback al código si el catálogo no lo tiene. */
  addOnDisplayName: string;
  quantity: number;
  totalCents: number;
  currency: string;
  checkoutUrl: string;
  expiresAtUtc: string;
  /** Con qué proveedor se abrió (Stripe | PayPal); null en las de antes. */
  checkoutProvider?: string | null;
  /** Paquete que sube, si es un cambio de tamaño (se abre desde el CRM). */
  upgradesTenantAddOnId?: string | null;
}

export interface AccountSubscription {
  plan: AccountPlan;
  period: AccountPeriod;
  pendingPlanChange: AccountPendingPlanChange | null;
  seats: AccountSeats;
  addOns: AccountAddOn[];
  openSeatCheckout: AccountOpenSeatCheckout | null;
  /** Fail-closed si un backend viejo no lo manda: la pantalla ignora el campo y cae al sessionStorage. */
  openAddOnCheckouts: AccountOpenAddOnCheckout[] | null;
  /** Lo que el plan da y TaxOffix tiene en pausa; ausente con un backend anterior. */
  pausedCapabilities?: AccountPausedCapability[] | null;
}

/** Cuerpo de `POST /subscriptions/me/renew-checkout`: renovar a mano una suscripción vencida. */
export interface StartRenewCheckoutRequest {
  successUrl: string;
  cancelUrl: string;
  /** Provider del picker (Stripe/PayPal). Opcional por compat; el backend cae a Stripe si no viene. */
  provider?: string;
  method?: string;
  /** "Pay what's due": asientos y add-ons elegidos. Sin ellos se renueva solo el plan. */
  seatIds?: string[];
  addOnIds?: string[];
}

/** Una cosa vencida (`GET /subscriptions/me/due`): el plan, un asiento o un add-on, con lo que cuesta. */
export interface DuePaymentItem {
  kind: 'Plan' | 'Seat' | 'AddOn' | string;
  id: string;
  description: string;
  grossCents: number;
  amountCents: number;
  discountCents: number;
  periodEndUtc: string;
  /** Solo en el plan y solo si su precio cambió: lo que costaba antes, sin descuento. */
  previousGrossCents?: number | null;
}

/** Lo vencido de la oficina. `planRequired`: el plan está vencido y va siempre. */
export interface DuePayment {
  planRequired: boolean;
  items: DuePaymentItem[];
  totalCents: number;
  discountCents: number;
  currency: string;
  discountLabel: string | null;
}

export interface StartRenewCheckoutResponse {
  renewalIntentId: string;
  checkoutUrl: string;
  paymentId: string;
  expiresAtUtc: string;
}

/** `GET /subscriptions/me/renew-checkout/{id}`: el front lo pollea al volver del proveedor. */
export interface RenewCheckoutStatus {
  renewalIntentId: string;
  status: string;
  amountCents: number;
  currency: string;
  checkoutUrl: string | null;
}

/** Fila de `GET /seats`: un asiento comprado (status del seat + renovación). La ocupación por usuario
 * se maneja ahora como capacidad lógica en Auth — ya no se asigna seat a user individual. */
export interface Seat {
  id: string;
  type: string;
  status: string;
  nextRenewalAtUtc: string | null;
  autoRenew: boolean;
}

export interface PagedSeats {
  items: Seat[];
  totalCount: number;
}

/** `GET /seats/quote`: el total lo calcula el backend, nunca el navegador. */
export interface SeatQuote {
  seatType: string;
  quantity: number;
  billingCycle: string;
  unitAmountCents: number;
  proratedUnitAmountCents: number;
  proratedTotalCents: number;
  currency: string;
  currentPeriodEndUtc: string;
  /** Descuento vigente sobre este cobro y lo que se paga con él; ausentes si no aplica. */
  discountCents?: number | null;
  netTotalCents?: number | null;
}

/** Cuerpo de `POST /seats/checkout`. */
export interface StartSeatCheckoutRequest {
  seatType: string;
  quantity: number;
  autoRenew: boolean;
  successUrl: string;
  cancelUrl: string;
  provider?: string;
  method?: string;
}

export interface StartSeatCheckoutResponse {
  seatPurchaseIntentId: string;
  checkoutUrl: string;
  paymentId: string;
  expiresAtUtc: string;
}

/** `GET /seats/checkout/{id}`: al volver del proveedor se pollea hasta que el webhook aprovisiona. */
export interface SeatCheckoutStatus {
  seatPurchaseIntentId: string;
  status: string;
  seatType: string;
  quantity: number;
  proratedTotalCents: number;
  currency: string;
  checkoutUrl: string | null;
}

/** Cuerpo de `POST /addons/checkout`. */
export interface StartAddOnCheckoutRequest {
  addOnCode: string;
  quantity: number;
  autoRenew: boolean;
  successUrl: string;
  cancelUrl: string;
  provider?: string;
  method?: string;
}

/** `GET /addons/checkout/{id}`: al volver del proveedor se pollea hasta que el webhook activa el add-on. */
export interface AddOnCheckoutStatus {
  addOnPurchaseIntentId: string;
  status: string;
  addOnCode: string;
  quantity: number;
  proratedTotalCents: number;
  currency: string;
  checkoutUrl: string | null;
}

export interface StartAddOnCheckoutResponse {
  addOnPurchaseIntentId: string;
  checkoutUrl: string;
  paymentId: string;
  expiresAtUtc: string;
}

/** Cuerpo de `POST /subscriptions/change-plan`. Sin ciclo se mantiene el actual. */
export interface ChangePlanRequest {
  planCode: string;
  billingCycle?: string | null;
  /** Con URLs de retorno el upgrade se cobra por checkout; sin ellas, off-session. */
  successUrl?: string | null;
  cancelUrl?: string | null;
  provider?: string;
  method?: string;
}

/**
 * 202 con `PaymentProcessing` cuando es un upgrade (el plan NO cambió todavía: falta el cobro); 204 sin
 * cuerpo cuando es un downgrade agendado o un cambio sin diferencia de precio.
 */
export interface ChangePlanResponse {
  status: string;
  planChangeRequestId: string | null;
  /** A dónde mandar al usuario a pagar el upgrade. Null cuando el cobro fue off-session. */
  checkoutUrl: string | null;
}

/**
 * `GET /subscriptions/change-plan/preview`: qué pasaría si se confirma, antes de confirmarlo. El backend
 * decide la dirección y el total; la pantalla solo lo muestra.
 */
export interface PlanChangePreview {
  direction: 'Upgrade' | 'Downgrade' | 'None';
  toPlanCode: string;
  toPlanName: string;
  billingCycle: string;
  amountCents: number;
  currency: string;
  currentAmountCents: number;
  chargedNow: boolean;
  effectiveAtUtc: string | null;
  seatsAfterChange: number;
  occupiedSeats: number | null;
  blocked: boolean;
  blockedReason: string | null;
  /** Lo que se cobra ahora, cosa por cosa (plan y, si cambia el ciclo, cada add-on y los asientos). */
  lines?: PlanChangePreviewLine[];
  /** Ahorro anual frente a seguir pagando mes a mes; 0 si no aplica. */
  savingsCents?: number;
  /** Por qué no se puede confirmar, en palabras del backend (p. ej. un add-on con un pago pendiente). */
  blockedMessage?: string | null;
  /** Descuento vigente que lleva el cobro (ya restado en amountCents) y cómo se lee. */
  discountCents?: number;
  discountLabel?: string | null;
  /** Qué cambia (F8); null si no se pudo calcular: no se pinta nada. */
  consequences?: PlanChangeConsequence[] | null;
}

export interface PlanChangePreviewLine {
  kind: string;
  description: string;
  quantity: number;
  unitAmountCents: number;
  amountCents: number;
}

/** Una línea del historial de pagos (`GET /payments-app/saas-payments`). Los montos vienen en centavos. */
export interface SaaSPaymentRow {
  id: string;
  status: string;
  type: string;
  amountCents: number;
  currency: string;
  refundedAmountCents: number;
  providerCode: string;
  paidAtUtc: string | null;
  createdAtUtc: string;
  /** El PDF se genera después del cobro: hasta que esté, no hay nada que descargar. */
  hasReceipt: boolean;
  /** El backend lo apaga cuando ya hay un pago posterior Succeeded sobre el mismo target
   * (misma suscripción/seat/add-on): la fila Failed quedó saldada y "Pay now" sería un cobro doble. */
  canRetry: boolean;
  /** Descuento del cobro (ya restado de amountCents) y su código enmascarado. Null sin descuento. */
  discountAmountCents?: number | null;
  discountLabel?: string | null;
  /** Lo que cobró (asiento, add-on, suscripción). "Pay now" de un asiento o add-on solo si sigue vencido. */
  targetId?: string | null;
}

/** `GET /payments-app/saas-payments/{id}/receipt`: URL firmada, de vida corta. */
export interface ReceiptDownloadUrl {
  downloadUrl: string;
  expiresAtUtc: string;
}

export interface SaaSPaymentsPage {
  items: SaaSPaymentRow[];
  totalCount: number;
}

/** `POST /seats/{seatId}/reactivate-checkout` — pago manual del admin para recuperar un seat Suspended/PastDue
 * y devolverlo a Active con un período nuevo. */
export interface StartSeatReactivationCheckoutRequest {
  successUrl: string;
  cancelUrl: string;
  /** Elegido en el picker. Opcional por compat; el backend cae a Stripe/Card si no viene. */
  provider?: string;
  method?: string;
}

export interface StartSeatReactivationCheckoutResponse {
  seatId: string;
  checkoutUrl: string;
  paymentId: string;
  expiresAtUtc: string;
}

/** `GET /auth/tenants/limits` — de acá sale el único dato que Subscription no tiene: los asientos en uso. */
export interface TenantLimits {
  planCode: string | null;
  maxUsers: number | null;
  activeUsers: number;
  pendingInvitations: number;
  availableSeats: number | null;
}

/** El descuento vigente de la suscripción (`GET subscriptions/me/discount`). */
export interface SubscriptionDiscount {
  source: 'Code' | 'Admin';
  percentBasisPoints: number | null;
  amountCents: number | null;
  currency: string | null;
  duration: 'Once' | 'Months' | 'Forever';
  months: number | null;
  appliesTo: 'Base' | 'BaseSeatsAddOns';
  planCode: string | null;
  startsAtUtc: string;
  endsAtUtc: string | null;
  reason: string | null;
}
