import { TestBed } from '@angular/core/testing';
import { TranslationStore } from './translation.store';

/** El lector de pantalla y el traductor del navegador leen el idioma de la etiqueta <html>. */
describe('TranslationStore', () => {
  afterEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
  });

  it('marca la página con el idioma guardado y con el que se elige', () => {
    localStorage.setItem('tpo.lang.v1', 'es');

    const store = TestBed.inject(TranslationStore);
    expect(document.documentElement.lang).toBe('es');

    store.toggle();
    expect(document.documentElement.lang).toBe('en');
  });

  it('en español el menú no deja palabras en inglés', () => {
    const store = TestBed.inject(TranslationStore);
    store.setLang('es');

    expect(store.c().nav.features).toBe('Características');
  });
});
