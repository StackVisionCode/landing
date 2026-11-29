import { Component, CUSTOM_ELEMENTS_SCHEMA, inject, signal } from '@angular/core';
import { TranslationStore } from '@core/i18n/translation.store';
import { LANDING_MEDIA } from '@landing/landing-media';

/**
 * Video de producto, justo después del hero. Muestra la portada con el botón de reproducir y solo
 * carga el video al pulsarlo. Mientras `LANDING_MEDIA.productVideo` esté vacío la sección se ve igual,
 * pero el botón queda deshabilitado: no hay nada que reproducir.
 */
@Component({
  selector: 'app-product-video',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './product-video.component.html',
})
export class ProductVideoComponent {
  protected readonly t = inject(TranslationStore).c;
  protected readonly media = LANDING_MEDIA;
  protected readonly playing = signal(false);

  protected play(): void {
    this.playing.set(true);
  }
}
