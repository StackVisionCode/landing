/**
 * Dominio, nombre y razón social de la plataforma tal como los publica Tenant (PlatformSettings). Este
 * módulo NO importa nada de la app: `main.ts` lo usa para leer la versión vigente ANTES de cargar la app,
 * así `site-config` (y todo lo que arma textos con la marca) ya nace con los valores de runtime.
 *
 * - Dominio: sale del host que sirve el landing (apex o `www.`), así el mismo build sirve cualquier dominio.
 * - Marca y razón social: de `GET https://api.{dominio}/platform/settings/public`.
 * - Sin navegador (prerender) o sin respuesta: los valores de respaldo de abajo.
 */
export interface PlatformRuntime {
  readonly domain: string;
  readonly brandName: string;
  readonly legalName: string;
}

export const PLATFORM_FALLBACK: PlatformRuntime = {
  domain: 'taxoffix.io',
  brandName: 'TaxOffix',
  legalName: 'TaxOffix LLC',
};

let current: PlatformRuntime = { ...PLATFORM_FALLBACK, domain: domainFromHost(currentHostname()) };

// Aparte de PlatformRuntime para no cambiar su forma: los usan el aviso "Escríbenos" de la demo y /support.
let supportEmail: string | null = null;
let salesEmail: string | null = null;

/** Contacto público para el pie de página. Lo que no está publicado queda en null y no se pinta. */
export interface PlatformContact {
  readonly email: string | null;
  /** E.164, para `tel:`. */
  readonly phone: string | null;
  readonly phoneDisplay: string | null;
  readonly faxDisplay: string | null;
  readonly street: string | null;
  /** `St. Petersburg, FL 33702`. */
  readonly cityLine: string | null;
}

const NO_CONTACT: PlatformContact = {
  email: null,
  phone: null,
  phoneDisplay: null,
  faxDisplay: null,
  street: null,
  cityLine: null,
};

let contact: PlatformContact = NO_CONTACT;

/** Redes que puede enlazar el pie, en el orden en que se muestran. */
const SOCIAL_NETWORKS = ['facebook', 'instagram', 'youTube', 'linkedIn', 'x'] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];

export interface SocialLink {
  readonly network: SocialNetwork;
  readonly url: string;
}

let socialLinks: readonly SocialLink[] = [];

/** Solo las redes con enlace publicado; una vacía no aparece. */
export function platformSocialLinks(): readonly SocialLink[] {
  return socialLinks;
}

export function platformRuntime(): PlatformRuntime {
  return current;
}

/** Email de soporte publicado; sin respuesta de la API, `support@{dominio}`. */
export function platformSupportEmail(): string {
  return supportEmail ?? `support@${current.domain}`;
}

/** Email de ventas publicado (`billingEmail` en la API, por compatibilidad); null si no está. */
export function platformSalesEmail(): string | null {
  return salesEmail;
}

/** PC-10 (D-77): agente DMCA publicado en la consola; null si falta algún dato obligatorio. */
export interface DmcaAgent {
  readonly name: string;
  readonly address: string;
  readonly email: string;
  readonly phone: string | null;
}

let dmcaAgent: DmcaAgent | null = null;

export function platformDmcaAgent(): DmcaAgent | null {
  return dmcaAgent;
}

export function platformContact(): PlatformContact {
  return contact;
}

/** Dominio de la plataforma a partir del host del landing; null-safe y con respaldo. */
export function domainFromHost(hostname: string | null): string {
  const host = (hostname ?? '').trim().toLowerCase().replace(/\.+$/, '');
  const labels = host.split('.').filter(Boolean);
  if (labels.length < 2 || host === 'localhost' || labels.every((label) => /^\d+$/.test(label))) {
    return PLATFORM_FALLBACK.domain;
  }
  return labels[0] === 'www' ? labels.slice(1).join('.') : host;
}

/** Lo que publica `/platform/settings/public` y usa el landing. */
export interface PublicPlatformSettings {
  readonly brandName?: unknown;
  readonly legalName?: unknown;
  readonly supportEmail?: unknown;
  readonly billingEmail?: unknown;
  readonly contactEmail?: unknown;
  readonly phone?: unknown;
  readonly phoneDisplay?: unknown;
  readonly fax?: unknown;
  readonly faxDisplay?: unknown;
  readonly socialLinks?: unknown;
  readonly address?: unknown;
  readonly dmcaAgent?: unknown;
}

/** Aplica marca, razón social y contacto publicados. Ignora valores vacíos o con forma inválida. */
export function applyPlatformSettings(settings: PublicPlatformSettings): void {
  const brandName = typeof settings.brandName === 'string' ? settings.brandName.trim() : '';
  const legalName = typeof settings.legalName === 'string' ? settings.legalName.trim() : '';
  const email = typeof settings.supportEmail === 'string' ? settings.supportEmail.trim() : '';
  if (email.includes('@')) {
    supportEmail = email;
  }
  current = {
    ...current,
    brandName: brandName || current.brandName,
    legalName: legalName || current.legalName,
  };
  const sales = text(settings.billingEmail);
  salesEmail = sales?.includes('@') ? sales : null;
  contact = contactOf(settings);
  dmcaAgent = dmcaAgentOf(settings.dmcaAgent);
  socialLinks = socialLinksOf(settings.socialLinks);
}

function socialLinksOf(value: unknown): readonly SocialLink[] {
  const links = (typeof value === 'object' && value ? value : {}) as Record<string, unknown>;
  return SOCIAL_NETWORKS.flatMap((network) => {
    const url = text(links[network]);
    return url?.startsWith('https://') ? [{ network, url }] : [];
  });
}

function dmcaAgentOf(value: unknown): DmcaAgent | null {
  const agent = (typeof value === 'object' && value ? value : {}) as Record<string, unknown>;
  const name = text(agent['name']);
  const address = text(agent['address']);
  const email = text(agent['email']);
  if (!name || !address || !email || !email.includes('@')) {
    return null;
  }
  return { name, address, email, phone: text(agent['phone']) };
}

function contactOf(settings: PublicPlatformSettings): PlatformContact {
  const email = text(settings.contactEmail);
  const validPhone = e164(settings.phone);
  const validFax = e164(settings.fax);
  const address = (settings.address ?? null) as Record<string, unknown> | null;
  const street = typeof address === 'object' && address ? text(address['street']) : null;
  const city = typeof address === 'object' && address ? text(address['city']) : null;
  const state = typeof address === 'object' && address ? text(address['state']) : null;
  const zip = typeof address === 'object' && address ? text(address['postalCode']) : null;
  const region = [state, zip].filter(Boolean).join(' ');
  const cityLine = [city, region].filter(Boolean).join(', ');
  return {
    email: email && email.includes('@') ? email : null,
    phone: validPhone,
    phoneDisplay: validPhone ? (text(settings.phoneDisplay) ?? validPhone) : null,
    faxDisplay: validFax ? (text(settings.faxDisplay) ?? validFax) : null,
    street,
    cityLine: cityLine || null,
  };
}

function e164(value: unknown): string | null {
  const number = text(value);
  return number && /^\+[1-9]\d{6,14}$/.test(number) ? number : null;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/**
 * Lee la versión vigente. Nunca falla ni tarda más de `timeoutMs`: si la API no contesta, el landing
 * arranca con los valores de respaldo.
 */
export async function loadPlatformRuntime(apiBase: string, timeoutMs = 2000): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${apiBase.replace(/\/+$/, '')}/platform/settings/public`, {
      signal: controller.signal,
    });
    if (response.ok) {
      applyPlatformSettings(await response.json());
    }
  } catch {
    // Sin API: respaldo.
  } finally {
    clearTimeout(timer);
  }
}

/** Base de la API para el host actual: el gateway local en localhost, `api.{dominio}` en el resto. */
export function apiBaseFor(hostname: string | null): string {
  const host = (hostname ?? '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' ? 'http://localhost:5047' : `https://api.${domainFromHost(hostname)}`;
}

/** Solo tests. */
export function resetPlatformRuntimeForTests(hostname: string | null = null): void {
  current = { ...PLATFORM_FALLBACK, domain: domainFromHost(hostname) };
  supportEmail = null;
  salesEmail = null;
  contact = NO_CONTACT;
  dmcaAgent = null;
  socialLinks = [];
}

function currentHostname(): string | null {
  return typeof window === 'undefined' ? null : window.location.hostname;
}
