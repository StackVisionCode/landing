import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TranslationStore } from '@core/i18n/translation.store';
import { BackToTopComponent } from './back-to-top.component';

describe('BackToTopComponent', () => {
  let fixture: ComponentFixture<BackToTopComponent>;
  const scrollTo = vi.fn();
  let reducedMotion = false;

  const button = () => fixture.nativeElement.querySelector('button') as HTMLButtonElement;
  const goDown = (pixels: number) => {
    vi.stubGlobal('scrollY', pixels);
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.clear();
    reducedMotion = false;
    scrollTo.mockReset();
    vi.stubGlobal('scrollTo', scrollTo);
    vi.stubGlobal('scrollY', 0);
    vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }));
    fixture = TestBed.createComponent(BackToTopComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('arriba no se ve ni se alcanza con el teclado; al bajar aparece y al volver se va', () => {
    expect(button().classList).toContain('invisible');
    goDown(900);
    expect(button().classList).not.toContain('invisible');
    goDown(10);
    expect(button().classList).toContain('invisible');
  });

  it('al pulsarlo sube con suavidad, o de golpe si la persona pidió menos movimiento', () => {
    goDown(900);
    button().click();
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });

    reducedMotion = true;
    button().click();
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });
  });

  it('el lector de pantalla lo nombra en los dos idiomas', () => {
    TestBed.inject(TranslationStore).setLang('en');
    fixture.detectChanges();
    expect(button().getAttribute('aria-label')).toBe('Back to top');
    TestBed.inject(TranslationStore).setLang('es');
    fixture.detectChanges();
    expect(button().getAttribute('aria-label')).toBe('Volver arriba');
  });

  it('deja de escuchar el desplazamiento al salir de la página', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    fixture.destroy();
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
  });
});
