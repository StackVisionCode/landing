/**
 * Contratos exactos del flujo de onboarding "pago primero" (Auth service,
 * rutas /onboarding/* y /auth/onboarding/terms/*, gateway sin prefijo /api).
 * Verificado archivo:línea contra TaxVsion_BackEnd — no inventar campos.
 */

export interface CreateEmailChallengeRequest {
  email: string;
  firstNameHint?: string;
  /** SP-27: token del reto anti-bots; Auth lo exige cuando tiene clave de Turnstile. */
  turnstileToken?: string;
}

export interface CreateEmailChallengeResponse {
  challengeId: string;
}

export interface VerifyEmailChallengeRequest {
  code: string;
}

export interface VerifyEmailChallengeResponse {
  expiresAtUtc: string;
  tokenType: string;
}

export type BillingCycle = 'Monthly' | 'Yearly';

export interface CreateOnboardingRequest {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  planId: string;
  emailVerificationChallengeId: string;
  billingCycle?: BillingCycle;
  autoRenew?: boolean;
  /** D-65: texto exacto de la casilla de cobro automático que aceptó; solo con autoRenew. */
  autoRenewConsentText?: string;
  /** PW-24: Términos aceptados antes del pago (versión vigente en en-US). */
  termsAccepted?: boolean;
  termsVersionId?: string;
  /** Las versiones de los demás documentos que nombraba la casilla. */
  includedTermsVersionIds?: string[];
  /** Idioma con el que se registra (en | es); el recibo del alta sale en él. */
  language?: 'en' | 'es';
}

export interface CreateOnboardingResponse {
  onboardingId: string;
  email: string;
  planId: string;
}

export interface StartCheckoutRequest {
  onboardingId: string;
  payerEmail: string;
  successUrl: string;
  cancelUrl: string;
  provider?: string;
  method?: string;
  referralCode?: string;
  /** Canal por el que llegó el enlace de referido (?ch=). Solo atribución, nunca descuento. */
  referralChannel?: string;
  /** Id del envío del código (?sid=, GUID): la atribución del referido guarda el canal real. */
  referralShareId?: string;
  promoCode?: string;
  giftCode?: string;
  /** True pide al provider guardar la tarjeta para cobros off-session (Automatic renewal). */
  storeMethodForOffSession?: boolean;
}

export interface StartCheckoutResponse {
  paymentId: string;
  checkoutUrl: string;
  expiresAtUtc: string;
  fullyCovered: boolean;
  grossAmountCents?: number;
  discountAmountCents?: number;
  netAmountCents?: number;
  currency?: string;
}

/**
 * Reanudación del pago desde el link del email de "pago fallido". La referencia opaca (del correo) es
 * la autorización — no viaja el onboardingId ni ninguna credencial de registro. El backend la canjea
 * en /onboarding/resume-checkout, reabre el mismo onboarding y devuelve un StartCheckoutResponse.
 */
export interface ResumeCheckoutRequest {
  reference: string;
  successUrl: string;
  cancelUrl: string;
  provider?: string;
  method?: string;
}

export interface ReconcileOnboardingPaymentResponse {
  onboardingId: string;
  paymentId: string | null;
  status: OnboardingStatusValue;
  registrationUrl: string | null;
  failureCode: string | null;
  failureMessage: string | null;
  // Presente solo en el camino de la cookie: habilita reintentar el pago sobre el mismo onboarding.
  payerEmail: string | null;
}

/** Una línea de la vista previa: un código (promo/gift) con su descuento, o por qué no sirve. */
export interface PricingPreviewLine {
  kind: 'Promo' | 'Gift' | string;
  /** Pista del código (primeros caracteres); el backend nunca lo devuelve completo. */
  codeHint: string;
  valid: boolean;
  discountAmountCents: number;
  errorCode: string | null;
  /** Lo que da el código y cuánto dura; ausentes en un backend viejo. */
  percentageBasisPoints?: number | null;
  fixedAmountCents?: number | null;
  duration?: 'Once' | 'Months' | 'Forever' | null;
  durationMonths?: number | null;
}

/** Bruto del plan → descuento de los códigos → neto a pagar (POST /onboarding/pricing-preview). */
export interface PricingPreview {
  grossAmountCents: number;
  discountAmountCents: number;
  netAmountCents: number;
  currency: string;
  fullyCovered: boolean;
  lines: PricingPreviewLine[];
}

export interface OnboardingPaymentOptionsResponse {
  options: OnboardingPaymentOption[];
}

export interface OnboardingPaymentOption {
  provider: string;
  method: string;
  displayName: string;
  enabled: boolean;
  priority: number;
  disabledReason: string | null;
}

export interface CheckSubdomainRequest {
  slug: string;
  token: string;
}

/** available:false con reason NO es un error HTTP — viene 200 OK igual. */
export interface CheckSubdomainResponse {
  available: boolean;
  reason: string | null;
  expiresAtUtc: string | null;
}

export interface PreviewRegistrationResponse {
  firstName: string;
  lastName: string;
  maskedEmail: string;
  planName: string | null;
}

export interface CompleteRegistrationRequest {
  token: string;
  password: string;
  officeName: string;
  subdomain: string;
  termsAccepted: boolean;
  termsVersionId: string;
  /** Zona IANA del navegador; opcional (sin ella o inválida, la oficina nace en UTC). */
  timeZoneId?: string;
}

export interface CompleteRegistrationResponse {
  /** Literal "Provisioning" en éxito. */
  status: string;
  /** Path relativo: "/onboarding/status" (POST con el token en el cuerpo). */
  statusUrl: string;
}

export type OnboardingStatusValue =
  | 'PendingPayment'
  | 'PaymentProcessing'
  | 'PaymentCompleted'
  | 'RegistrationPending'
  | 'Provisioning'
  | 'ProvisioningFailed'
  | 'ManualReview'
  | 'Completed'
  | 'PaymentFailed'
  | 'Cancelled'
  | 'Expired'
  | 'Refunded';

export interface OnboardingStatusResponse {
  status: OnboardingStatusValue;
  currentStep: string | null;
  failureReason: string | null;
  failureCode: string | null;
  redirectUrl: string | null;
}

export interface TermsVersionResponse {
  termsVersionId: string;
  kind: string;
  version: string;
  contentUri: string | null;
  contentHash: string | null;
  locale: string;
  effectiveFromUtc: string;
  effectiveUntilUtc: string | null;
}

/** Body de error del backend: `Error(Code, Message)`. */
export interface ApiErrorBody {
  code: string;
  message: string;
}
