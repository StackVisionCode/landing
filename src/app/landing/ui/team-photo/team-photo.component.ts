import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { TranslationStore } from '@core/i18n/translation.store';
import { DemoBookingService } from '@landing/demo-booking.service';
import { LANDING_MEDIA } from '@landing/landing-media';

/**
 * Dos bloques de texto con foto, espejados: el día a día de la oficina y, debajo (id `clients`),
 * lo que vive el cliente. Las fotos salen de LANDING_MEDIA.
 */
@Component({
  selector: 'app-team-photo',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './team-photo.component.html',
})
export class TeamPhotoComponent {
  protected readonly t = inject(TranslationStore).c;
  protected readonly booking = inject(DemoBookingService);
  protected readonly media = LANDING_MEDIA;
  /** Un icono por chip de "Firmar / Pagar / Descargar documentos", en el mismo orden que el copy. */
  protected readonly chipIcons = ['create-outline', 'card-outline', 'download-outline'];
}
