import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AccountTermsService } from '@core/account/account-terms.service';
import { AccountSessionStore } from '@core/auth/account-session.store';
import { TranslationStore } from '@core/i18n/translation.store';
import { LegalService } from '@core/legal/legal.service';
import { legalDocument, version } from '@core/legal/legal.testing';
import { AccountAcceptTermsComponent } from './account-accept-terms.component';

describe('AccountAcceptTermsComponent', () => {
  afterEach(() => localStorage.clear());

  function create(library = [legalDocument('terms'), legalDocument('billing'), legalDocument('aup')]) {
    const pending = ['terms', 'billing', 'aup'].map(slug => ({
      slug,
      titleEn: `${slug} (en)`,
      titleEs: `${slug} (es)`,
      termsVersionId: `${slug}-1`,
      accepted: slug === 'terms',
    }));
    const terms = {
      status: vi.fn(() => of({ accepted: false, currentVersion: null, acceptedVersion: null, documents: pending })),
      accept: vi.fn((_ids: readonly string[], _locale: string) =>
        throwError(() => new HttpErrorResponse({ status: 409, error: { code: 'Terms.VersionChanged' } })),
      ),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AccountTermsService, useValue: terms },
        { provide: LegalService, useValue: { documents: () => of(library) } },
        { provide: AccountSessionStore, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(AccountAcceptTermsComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const accept = () => {
      page.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
      fixture.detectChanges();
      page.querySelector<HTMLButtonElement>('button')!.click();
      fixture.detectChanges();
    };
    return { page, terms, accept, component: fixture.componentInstance };
  }

  it('nombra y enlaza solo lo que falta por aceptar', () => {
    const { page } = create();
    const links = Array.from(page.querySelectorAll('a'), link => [link.getAttribute('href'), link.textContent]);

    expect(links).toEqual([
      ['/legal/billing', 'billing (en)'],
      ['/legal/aup', 'aup (en)'],
    ]);
    expect(page.textContent!.replace(/\s+/g, ' ')).toContain('on behalf of my office, to the billing (en) and aup (en)');
  });

  it('dice qué versiones aceptó; si una cambió mientras leía, vuelve a pedir la casilla', () => {
    const { page, terms, accept, component } = create();
    accept();

    expect(terms.accept).toHaveBeenCalledWith(['billing-1', 'aup-1'], 'en-US');
    expect(page.textContent).toContain('One of these documents was just updated.');
    expect(component.agreed()).toBe(false);
    expect(terms.status).toHaveBeenCalledTimes(2);
  });

  it('registra español solo si todo lo que se acepta está publicado en español', () => {
    const all = create();
    TestBed.inject(TranslationStore).setLang('es');
    all.accept();
    expect(all.terms.accept).toHaveBeenCalledWith(['billing-1', 'aup-1'], 'es-US');
    TestBed.resetTestingModule();

    const onlyEnglish = version('2026-12-08', { termsVersionId: 'aup-1', locales: ['en-US'] });
    const some = create([legalDocument('billing'), legalDocument('aup', { current: onlyEnglish })]);
    TestBed.inject(TranslationStore).setLang('es');
    some.accept();
    expect(some.terms.accept).toHaveBeenCalledWith(['billing-1', 'aup-1'], 'en-US');
  });
});
