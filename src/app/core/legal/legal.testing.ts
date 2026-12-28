import type { LegalDocument, LegalText, LegalVersion } from './legal.model';

/** Datos de prueba del centro legal. */
export const version = (label: string, overrides: Partial<LegalVersion> = {}): LegalVersion => ({
  termsVersionId: `id-${label}`,
  version: label,
  effectiveFromUtc: `${label}T05:00:00Z`,
  effectiveUntilUtc: null,
  locales: ['en-US', 'es-US'],
  ...overrides,
});

export const legalDocument = (slug: string, overrides: Partial<LegalDocument> = {}): LegalDocument => ({
  code: slug,
  slug,
  titleEn: `${slug} (en)`,
  titleEs: `${slug} (es)`,
  audience: 'Offices',
  acceptance: 'Office',
  current: version('2026-12-08', { termsVersionId: `${slug}-1` }),
  next: null,
  ...overrides,
});

export const legalText = (document: LegalDocument, overrides: Partial<LegalText> = {}): LegalText => ({
  document,
  termsVersionId: document.current?.termsVersionId ?? 'none',
  version: '2026-12-08',
  locale: 'en-US',
  effectiveFromUtc: '2026-12-08T05:00:00Z',
  effectiveUntilUtc: null,
  isCurrent: true,
  hasPdf: true,
  html: '<h2 id="fees">1. Fees</h2><p>We bill monthly.</p><h2 id="refunds">2. Refunds</h2><p>Monthly fees are final.</p>',
  ...overrides,
});
