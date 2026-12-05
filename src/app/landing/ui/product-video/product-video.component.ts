import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, computed, inject, signal } from '@angular/core';
import { TranslationStore } from '@core/i18n/translation.store';
import { LANDING_MEDIA } from '@landing/landing-media';

/** Por debajo de este ancho se usa el video vertical (celular). */
const MOBILE_QUERY = '(max-width: 639px)';

/**
 * Video de producto, justo después del hero. Muestra la portada con el botón de reproducir y solo
 * carga el video al pulsarlo. Hay un video por idioma, en horizontal para escritorio y en vertical
 * para celular; si cambia el idioma o el ancho de la pantalla, vuelve a la portada del que toca.
 */
@Component({
  selector: 'app-product-video',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './product-video.component.html',
})
export class ProductVideoComponent {
  private readonly store = inject(TranslationStore);
  protected readonly t = this.store.c;
  protected readonly playing = signal(false);
  protected readonly mobile = signal(false);

  protected readonly video = computed(() => {
    const set = LANDING_MEDIA.productVideo[this.store.lang()];
    return this.mobile() ? { src: set.mobile, poster: set.mobilePoster } : { src: set.web, poster: set.webPoster };
  });

  constructor() {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const query = window.matchMedia(MOBILE_QUERY);
    this.mobile.set(query.matches);
    const onChange = (event: MediaQueryListEvent) => {
      this.mobile.set(event.matches);
      this.playing.set(false);
    };
    query.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', onChange));
  }

  protected play(): void {
    this.playing.set(true);
  }
}
