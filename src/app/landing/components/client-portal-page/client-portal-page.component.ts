import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, afterNextRender, computed, effect, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { TranslationStore } from '@core/i18n/translation.store';
import { PORTAL_COPY } from '@core/i18n/portal-copy';
import { LANDING_MEDIA } from '@landing/landing-media';
import { NavbarComponent } from '@landing/ui/navbar/navbar.component';
import { CtaComponent } from '@landing/ui/cta/cta.component';

/** Una línea del dibujo del hero (pista blanca) y los puntos que la recorren. */
interface Track {
  d: string;
  dots: { color: string; dur: number; delay: number }[];
}

/**
 * Página del portal y la app del cliente (/client-portal), a la que lleva "Conocer el portal" del banner.
 * Hero con el ícono de la app en un disco sobre pistas por las que corren puntos, las funciones del
 * portal con capturas reales (datos ficticios), la app móvil y los detalles de marca y seguridad.
 */
@Component({
  selector: 'app-client-portal-page',
  imports: [NavbarComponent, CtaComponent, NgTemplateOutlet],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './client-portal-page.component.html',
  styleUrl: './client-portal-page.component.css',
})
export class ClientPortalPageComponent {
  private readonly store = inject(TranslationStore);
  protected readonly lang = this.store.lang;
  protected readonly p = computed(() => PORTAL_COPY[this.store.lang()]);
  protected readonly media = LANDING_MEDIA;

  /** Capturas del portal por idioma: escritorio por función y móvil para la sección de la app. */
  protected readonly shots = computed(() => {
    // Por ahora el portal solo existe en inglés: las capturas son las mismas en los dos idiomas.
    return {
      desk: (key: string) => `img/portal/desk-${key}.jpg`,
      mob: (key: string) => `img/portal/mob-${key}.jpg`,
    };
  });

  protected readonly tracks: Track[] = [
    {
      d: 'M700 -40 L1190 760',
      dots: [
        { color: '#057BC1', dur: 11, delay: 0 },
        { color: '#22C55E', dur: 11, delay: 3.7 },
        { color: '#F59E0B', dur: 11, delay: 7.4 },
      ],
    },
    {
      d: 'M300 760 L1520 100',
      dots: [
        { color: '#67BAF4', dur: 14, delay: 1.2 },
        { color: '#22C55E', dur: 14, delay: 5.9 },
        { color: '#057BC1', dur: 14, delay: 10.6 },
      ],
    },
    {
      d: 'M1500 470 L1040 -40',
      dots: [
        { color: '#F59E0B', dur: 9, delay: 2 },
        { color: '#67BAF4', dur: 9, delay: 6.5 },
      ],
    },
  ];

  /** Teléfonos de la sección de la app, en orden: subida con cámara, inicio y el menú "More" abierto. */
  protected readonly phones = [{ key: 'upload' }, { key: 'home' }, { key: 'menu' }];

  /** Muestras de marca en la tarjeta "Con el logo y los colores de tu oficina". */
  protected readonly brandTones = ['#057BC1', '#0F766E', '#7C3AED', '#B45309'];

  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(this.p().metaTitle));

    // Cada bloque con data-reveal aparece (sube y se aclara) la primera vez que entra en pantalla. Se
    // buscan en el documento en cada revisión, no una sola vez: la hidratación cambia los nodos del
    // prerender y un IntersectionObserver creado al inicio se quedaba mirando elementos ya retirados.
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      let frame = 0;
      const check = () => {
        frame = 0;
        const limit = window.innerHeight * 0.92;
        const pending = document.querySelectorAll<HTMLElement>('app-client-portal-page [data-reveal]:not(.is-in)');
        pending.forEach((el) => {
          if (el.getBoundingClientRect().top < limit) el.classList.add('is-in');
        });
      };
      const schedule = () => {
        if (!frame) frame = requestAnimationFrame(check);
      };
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule, { passive: true });
      // Primeras revisiones sin esperar al scroll (lo que ya está en pantalla al cargar), también después
      // de que termine la hidratación.
      const timers = [50, 600, 1500, 3000].map((ms) => setTimeout(check, ms));
      destroyRef.onDestroy(() => {
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', schedule);
        timers.forEach(clearTimeout);
        cancelAnimationFrame(frame);
      });
    });
  }

  protected scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
