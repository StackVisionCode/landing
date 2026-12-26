import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { TranslationStore } from '@core/i18n/translation.store';
import { OnboardingService } from '@core/onboarding/onboarding.service';
import { LegalPageComponent } from './legal-page.component';

describe('LegalPageComponent', () => {
  afterEach(() => localStorage.clear());

  it('dice la fecha de vigencia en el idioma de la página', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { kind: 'TermsOfService' } } } },
        { provide: OnboardingService, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(LegalPageComponent);
    const page = fixture.componentInstance as unknown as {
      load: () => void;
      step: ReturnType<typeof signal<string>>;
      effectiveFromUtc: ReturnType<typeof signal<string | null>>;
    };
    page.load = () => undefined;
    fixture.detectChanges();
    page.step.set('ready');
    page.effectiveFromUtc.set('2026-12-12T15:00:00Z');

    TestBed.inject(TranslationStore).setLang('es');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('12 de diciembre de 2026');

    TestBed.inject(TranslationStore).setLang('en');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('December 12, 2026');
  });
});
