import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationStore } from '@core/i18n/translation.store';
import { SocialNetwork, platformContact, platformDmcaAgent, platformSocialLinks } from '@core/config/platform-runtime';
import { PLATFORM_BRAND, PLATFORM_LEGAL_NAME } from '@core/config/site-config';
import { DemoBookingService } from '@landing/demo-booking.service';
import { LANDING_MEDIA } from '@landing/landing-media';

/** Nombre de marca (no se traduce) e icono de cada red. */
const SOCIAL: Readonly<Record<SocialNetwork, { name: string; icon: string }>> = {
  facebook: { name: 'Facebook', icon: 'logo-facebook' },
  instagram: { name: 'Instagram', icon: 'logo-instagram' },
  youTube: { name: 'YouTube', icon: 'logo-youtube' },
  linkedIn: { name: 'LinkedIn', icon: 'logo-linkedin' },
  x: { name: 'X', icon: 'logo-x' },
};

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
  /** Correo, teléfono, fax, dirección y redes publicados en la consola (System → Platform brand). */
  protected readonly contact = platformContact();
  protected readonly hasContact = Object.values(this.contact).some(Boolean);
  /** Calle y ciudad por separado: en el teléfono van en dos líneas. */
  protected readonly addressLines = [this.contact.street, this.contact.cityLine].filter(Boolean);
  protected readonly social = platformSocialLinks().map((link) => ({ ...SOCIAL[link.network], url: link.url }));
  /** PC-10: el enlace DMCA solo aparece con el agente publicado. */
  protected readonly hasDmcaAgent = platformDmcaAgent() !== null;

  protected readonly t = inject(TranslationStore).c;
  protected readonly booking = inject(DemoBookingService);
  protected readonly year = new Date().getFullYear();
  protected readonly media = LANDING_MEDIA;
}
