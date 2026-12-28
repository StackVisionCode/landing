import type { Lang } from '@core/i18n/translation.model';

// Contratos públicos de `auth/legal` (LegalController del backend): se leen sin sesión.

export interface LegalVersion {
  termsVersionId: string;
  version: string;
  effectiveFromUtc: string;
  effectiveUntilUtc: string | null;
  locales: string[];
}

export interface LegalDocument {
  code: string;
  slug: string;
  titleEn: string;
  titleEs: string;
  audience: 'Offices' | 'Clients' | 'Everyone';
  acceptance: 'Office' | 'Person' | 'IncludedInOffice' | 'NoticeOnly';
  current: LegalVersion | null;
  next: LegalVersion | null;
}

/** El texto de una versión. `locale` dice en qué idioma va: sin traducción publicada, llega en inglés. */
export interface LegalText {
  document: LegalDocument;
  termsVersionId: string;
  version: string;
  locale: string;
  effectiveFromUtc: string;
  effectiveUntilUtc: string | null;
  isCurrent: boolean;
  hasPdf: boolean;
  html: string;
}

export interface LegalHistory {
  document: LegalDocument;
  versions: LegalVersion[];
}

/** Un documento que se acepta: lo mínimo para nombrarlo, enlazarlo y decir qué versión se vio. */
export type LegalAgreement = Pick<LegalDocument, 'slug' | 'titleEn' | 'titleEs'> & { termsVersionId: string };

/** Los textos legales se publican por región; el sitio solo distingue idioma. */
export const LEGAL_LOCALES: Readonly<Record<Lang, string>> = { en: 'en-US', es: 'es-US' };

export function legalTitle(document: { titleEn: string; titleEs: string }, lang: Lang): string {
  return lang === 'es' ? document.titleEs : document.titleEn;
}

/** El día en que rige: los documentos cambian de día en la zona de la empresa (Miami), no en la de quien lee. */
export function legalDay(utc: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LEGAL_LOCALES[lang], { dateStyle: 'long', timeZone: 'America/New_York' }).format(
    new Date(utc),
  );
}

/** Lo que la oficina acepta con una sola casilla: los Términos y los documentos que forman parte de ellos. */
export function officeAgreements(documents: readonly LegalDocument[]): LegalAgreement[] {
  return documents.flatMap(({ acceptance, current, slug, titleEn, titleEs }) =>
    current && (acceptance === 'Office' || acceptance === 'IncludedInOffice')
      ? [{ slug, titleEn, titleEs, termsVersionId: current.termsVersionId }]
      : [],
  );
}
