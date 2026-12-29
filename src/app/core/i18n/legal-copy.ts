import type { Lang } from './translation.model';
import { PLATFORM_BRAND } from '@core/config/site-config';

/** Copy del centro legal público (/legal, /terms, /privacy). Los documentos vienen del servidor. */
export interface LegalCopy {
  center: string;
  intro: string;
  switchLang: string;
  audience: Record<'Offices' | 'Clients' | 'Everyone', string>;
  inEffectSince: (day: string) => string;
  effectiveOn: (day: string) => string;
  newVersionFrom: (day: string) => string;
  readNewVersion: string;
  replaced: (from: string, until: string) => string;
  notYet: (day: string) => string;
  readCurrent: string;
  version: (label: string) => string;
  previousVersions: string;
  versionsOf: (title: string) => string;
  period: (from: string, until: string) => string;
  inEffectNow: string;
  downloadPdf: string;
  contents: string;
  englishOnly: string;
  englishControls: string;
  loading: string;
  error: string;
  notFound: string;
  tryAgain: string;
  empty: string;
  allDocuments: string;
}

const en: LegalCopy = {
  center: 'Legal center',
  intro: `The documents that govern the use of ${PLATFORM_BRAND}, with every version we have published.`,
  switchLang: 'Español',
  audience: { Offices: 'For tax offices', Clients: 'For clients of an office', Everyone: 'For everyone' },
  inEffectSince: (day) => `In effect since ${day}`,
  effectiveOn: (day) => `Takes effect on ${day}`,
  newVersionFrom: (day) => `A new version takes effect on ${day}.`,
  readNewVersion: 'Read the new version',
  replaced: (from, until) => `This version was in effect from ${from} to ${until}.`,
  notYet: (day) => `This version is not in effect yet. It takes effect on ${day}.`,
  readCurrent: 'Read the version in effect',
  version: (label) => `Version ${label}`,
  previousVersions: 'All versions',
  versionsOf: (title) => `${title}: all versions`,
  period: (from, until) => `${from} – ${until}`,
  inEffectNow: 'In effect',
  downloadPdf: 'Download PDF',
  contents: 'Contents',
  englishOnly: 'This document is only available in English.',
  englishControls: 'This is a translation. If it differs from the English version, the English version controls.',
  loading: 'Loading…',
  error: 'We could not load this page right now. Please try again.',
  notFound: 'We could not find that document or version.',
  tryAgain: 'Try again',
  empty: 'There are no published documents yet.',
  allDocuments: 'All legal documents',
};

const es: LegalCopy = {
  center: 'Centro legal',
  intro: `Los documentos que rigen el uso de ${PLATFORM_BRAND}, con todas las versiones que hemos publicado.`,
  switchLang: 'English',
  audience: { Offices: 'Para oficinas de impuestos', Clients: 'Para clientes de una oficina', Everyone: 'Para todos' },
  inEffectSince: (day) => `Vigente desde el ${day}`,
  effectiveOn: (day) => `Entra en vigor el ${day}`,
  newVersionFrom: (day) => `Una nueva versión entra en vigor el ${day}.`,
  readNewVersion: 'Leer la nueva versión',
  replaced: (from, until) => `Esta versión estuvo vigente del ${from} al ${until}.`,
  notYet: (day) => `Esta versión todavía no rige. Entra en vigor el ${day}.`,
  readCurrent: 'Leer la versión vigente',
  version: (label) => `Versión ${label}`,
  previousVersions: 'Todas las versiones',
  versionsOf: (title) => `${title}: todas las versiones`,
  period: (from, until) => `${from} – ${until}`,
  inEffectNow: 'Vigente',
  downloadPdf: 'Descargar PDF',
  contents: 'Contenido',
  englishOnly: 'Este documento solo está disponible en inglés.',
  englishControls: 'Esta es una traducción. Si difiere de la versión en inglés, vale la versión en inglés.',
  loading: 'Cargando…',
  error: 'No pudimos cargar esta página en este momento. Inténtalo de nuevo.',
  notFound: 'No encontramos ese documento o esa versión.',
  tryAgain: 'Reintentar',
  empty: 'Todavía no hay documentos publicados.',
  allDocuments: 'Todos los documentos legales',
};

export const LEGAL_COPY: Record<Lang, LegalCopy> = { en, es };
