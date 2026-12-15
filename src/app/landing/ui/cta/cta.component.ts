import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationStore } from '@core/i18n/translation.store';
import { platformContact, platformDmcaAgent } from '@core/config/platform-runtime';
import { PLATFORM_BRAND, PLATFORM_LEGAL_NAME } from '@core/config/site-config';
import { DemoBookingService } from '@landing/demo-booking.service';
import { LANDING_MEDIA } from '@landing/landing-media';

/** CTA final sobre foto de oficina + pie de página. */
@Component({
  selector: 'app-cta',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [RouterLink],
  templateUrl: './cta.component.html',
})
export class CtaComponent {
  /** Marca y razón social de la plataforma (site-config), nunca escritas en el template. */
  protected readonly brand = PLATFORM_BRAND;
  protected readonly legalName = PLATFORM_LEGAL_NAME;
  /** Correo, teléfono y dirección publicados en la consola (System → Platform brand). */
  protected readonly contact = platformContact();
  protected readonly hasContact = Object.values(this.contact).some(Boolean);
  protected readonly addressLine = [this.contact.street, this.contact.cityLine].filter(Boolean).join(', ');
  /** PC-10: el enlace DMCA solo aparece con el agente publicado. */
  protected readonly hasDmcaAgent = platformDmcaAgent() !== null;

  protected readonly t = inject(TranslationStore).c;
  protected readonly booking = inject(DemoBookingService);
  protected readonly year = new Date().getFullYear();
  protected readonly media = LANDING_MEDIA;
}
