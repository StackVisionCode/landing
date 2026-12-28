import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LANDING_COPY } from '@core/i18n/landing-copy';
import { TranslationStore } from '@core/i18n/translation.store';
import { HeroComponent } from './hero.component';

describe('HeroComponent', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => TestBed.resetTestingModule());

  it('la portada dice el eslogan en inglés y en español', () => {
    const fixture = TestBed.createComponent(HeroComponent);
    const slogan = () => {
      fixture.detectChanges();
      return [...fixture.nativeElement.querySelectorAll('h1 span')].map((line) => line.textContent.trim());
    };

    TestBed.inject(TranslationStore).setLang('en');
    expect(slogan()).toEqual(['One platform,', 'infinite possibilities.']);
    TestBed.inject(TranslationStore).setLang('es');
    expect(slogan()).toEqual(['Una plataforma,', 'infinitas posibilidades.']);
  });

  it('el eslogan anterior no queda en ningún título', () => {
    for (const copy of [LANDING_COPY.en, LANDING_COPY.es]) {
      const titles = [copy.v4.video.title, ...copy.demoBooking.agenda.map((step) => step.title)];
      expect(titles.join(' ')).not.toMatch(/your office in one place|tu oficina en un solo lugar/i);
    }
  });
});
