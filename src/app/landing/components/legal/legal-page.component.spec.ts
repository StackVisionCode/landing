import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { TranslationStore } from '@core/i18n/translation.store';
import type { LegalText } from '@core/legal/legal.model';
import { LegalService } from '@core/legal/legal.service';
import { legalDocument, legalText, version } from '@core/legal/legal.testing';
import { LegalPageComponent } from './legal-page.component';

describe('LegalPageComponent', () => {
  afterEach(() => localStorage.clear());

  const terms = legalDocument('terms', { titleEn: 'Terms of Service', titleEs: 'Términos del servicio' });

  async function open(url: string, answer: (locale: string, version: string | null) => LegalText | number) {
    const text = vi.fn((_slug: string, locale: string, label: string | null) => {
      const result = answer(locale, label);
      return typeof result === 'number' ? throwError(() => new HttpErrorResponse({ status: result })) : of(result);
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'legal/:slug', component: LegalPageComponent },
          { path: 'legal/:slug/:version', component: LegalPageComponent },
          { path: 'terms', component: LegalPageComponent, data: { slug: 'terms' } },
        ]),
        {
          provide: LegalService,
          useValue: { text, pdfUrl: (slug: string, locale: string, label: string) => `/pdf/${slug}/${locale}/${label}` },
        },
      ],
    });
    const harness = await RouterTestingHarness.create(url);
    harness.detectChanges();
    const page = harness.routeNativeElement as HTMLElement;
    const read = (role?: string) => (role ? page.querySelector(`[data-role="${role}"]`) : page)?.textContent?.replace(/\s+/g, ' ').trim();
    return { harness, page, read, text };
  }

  it('/terms sigue abriendo el vigente, con su índice, su versión y su PDF', async () => {
    const { page, read, text } = await open('/terms', () => legalText(terms));

    expect(text).toHaveBeenCalledWith('terms', 'en-US', null);
    expect(read()).toContain('Terms of Service');
    expect(read()).toContain('In effect since December 8, 2026');
    expect(read('legal-contents')).toContain('2. Refunds');
    expect(page.querySelector('.legal-prose #refunds')).not.toBeNull();
    expect(page.querySelector('[data-role="legal-pdf"]')!.getAttribute('href')).toBe('/pdf/terms/en-US/2026-12-08');
    expect(read('legal-not-current')).toBeUndefined();
  });

  it('avisa de la versión que viene, con su enlace', async () => {
    const { page, read } = await open('/legal/terms', () =>
      legalText({ ...terms, next: version('2027-02-01') }),
    );

    expect(read('legal-upcoming')).toContain('A new version takes effect on February 1, 2027.');
    expect(page.querySelector('[data-role="legal-upcoming"] a')!.getAttribute('href')).toBe('/legal/terms/2027-02-01');
  });

  it('una versión anterior se puede leer siempre, y dice que ya no rige', async () => {
    const { read, text } = await open('/legal/terms/2025-01-01', () =>
      legalText(terms, {
        version: '2025-01-01',
        effectiveFromUtc: '2025-01-01T05:00:00Z',
        effectiveUntilUtc: '2026-12-08T05:00:00Z',
        isCurrent: false,
      }),
    );

    expect(text).toHaveBeenCalledWith('terms', 'en-US', '2025-01-01');
    expect(read('legal-not-current')).toContain('This version was in effect from January 1, 2025 to December 8, 2026.');
    expect(read()).not.toContain('In effect since');
  });

  it('una versión que todavía no rige lo dice', async () => {
    const { read } = await open('/legal/terms/2099-02-01', () =>
      legalText(terms, { version: '2099-02-01', effectiveFromUtc: '2099-02-01T05:00:00Z', isCurrent: false }),
    );

    expect(read('legal-not-current')).toContain('It takes effect on February 1, 2099.');
  });

  it('al cambiar de idioma pide el texto en ese idioma, y dice cuál manda', async () => {
    const { harness, page, read, text } = await open('/legal/terms', locale => legalText(terms, { locale }));
    expect(read('legal-language-notice')).toBeUndefined();

    TestBed.inject(TranslationStore).setLang('es');
    harness.detectChanges();

    expect(text).toHaveBeenLastCalledWith('terms', 'es-US', null);
    expect(read()).toContain('Términos del servicio');
    expect(read('legal-language-notice')).toContain('vale la versión en inglés');
    expect(page.querySelector('.legal-prose')!.getAttribute('lang')).toBe('es');
  });

  it('sin traducción publicada enseña el inglés y lo dice', async () => {
    const { harness, page, read } = await open('/legal/terms', () => legalText(terms));
    TestBed.inject(TranslationStore).setLang('es');
    harness.detectChanges();

    expect(read('legal-language-notice')).toBe('Este documento solo está disponible en inglés.');
    expect(page.querySelector('.legal-prose')!.getAttribute('lang')).toBe('en');
  });

  it('un documento que no existe lleva al índice; un fallo se puede reintentar', async () => {
    const missing = await open('/legal/nope', () => 404);
    expect(missing.read('legal-not-found')).toBeTruthy();
    TestBed.resetTestingModule();

    let fails = true;
    const { harness, page, read } = await open('/legal/terms', () => (fails ? 500 : legalText(terms)));
    fails = false;
    page.querySelector<HTMLButtonElement>('[data-role="legal-retry"]')!.click();
    harness.detectChanges();
    expect(read()).toContain('We bill monthly.');
  });
});
