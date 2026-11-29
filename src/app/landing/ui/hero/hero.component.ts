import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { TranslationStore } from '@core/i18n/translation.store';
import { DemoBookingService } from '@landing/demo-booking.service';
import { LANDING_MEDIA } from '@landing/landing-media';

/**
 * Hero V4: fondo a pantalla completa (video en bucle, o la foto mientras no haya video), una sola
 * frase abajo a la izquierda y los botones abajo a la derecha. El resto del mensaje vive en las
 * secciones siguientes.
 */
@Component({
  selector: 'app-hero',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.css',
})
export class HeroComponent {
  protected readonly t = inject(TranslationStore).c;
  protected readonly booking = inject(DemoBookingService);
  protected readonly media = LANDING_MEDIA;
}
