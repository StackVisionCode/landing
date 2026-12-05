import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationStore } from '@core/i18n/translation.store';
import { PLATFORM_BRAND } from '@core/config/site-config';
import { LANDING_MEDIA } from '@landing/landing-media';

interface HomeApp {
  icon: string;
  /** Clases del recuadro del icono: fondo y color del glifo. */
  tone: string;
}

/**
 * Banner a todo el ancho que anuncia la app de clientes, justo encima de Precios. El móvil es el
 * marco real (PNG con la pantalla transparente) sobre una pantalla de inicio dibujada en HTML: el
 * icono de la app es el real y el resto son recreaciones genéricas, no los iconos de Apple.
 */
@Component({
  selector: 'app-app-banner',
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './app-banner.component.html',
})
export class AppBannerComponent {
  protected readonly t = inject(TranslationStore).c;
  protected readonly brand = PLATFORM_BRAND;
  protected readonly media = LANDING_MEDIA;

  /** Mismo orden que `v4.app.homeApps`; el calendario va aparte porque no lleva icono sino la fecha. */
  protected readonly apps: HomeApp[] = [
    { icon: '', tone: 'bg-white' },
    { icon: 'flower-outline', tone: 'bg-white text-[#FF9F0A]' },
    { icon: 'camera-outline', tone: 'bg-[#8E8E93] text-[#1C1C1E]' },
    { icon: 'mail-outline', tone: 'bg-[#1E90FF] text-white' },
    { icon: 'document-text-outline', tone: 'bg-[#FFD60A] text-white' },
    { icon: 'chatbubble-outline', tone: 'bg-[#34C759] text-white' },
    { icon: 'settings-outline', tone: 'bg-[#636366] text-[#E5E5EA]' },
  ];
}
