import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { TranslationStore } from '@core/i18n/translation.store';
import { PORTAL_COPY } from '@core/i18n/portal-copy';
import { LANDING_MEDIA } from '@landing/landing-media';
import { DemoBookingService } from '@landing/demo-booking.service';
import { NavbarComponent } from '@landing/ui/navbar/navbar.component';
import { BackToTopComponent } from '@landing/ui/back-to-top/back-to-top.component';
import { CtaComponent } from '@landing/ui/cta/cta.component';

/**
 * Página del portal y la app del cliente (/client-portal), a la que lleva "Conocer el portal" del banner.
 * Hero con una oficina atendiendo a un cliente de fondo y el inicio del portal debajo; las funciones del
 * portal web con capturas reales (datos ficticios); la app nativa de iPhone en una sección pegajosa que
 * pasa por cada módulo al bajar; y los detalles de marca y seguridad.
 */
@Component({
  selector: 'app-client-portal-page',
  imports: [BackToTopComponent, NavbarComponent, CtaComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './client-portal-page.component.html',
  styleUrl: './client-portal-page.component.css',
})
export class ClientPortalPageComponent {
  private readonly store = inject(TranslationStore);
  protected readonly t = this.store.c;
  protected readonly p = computed(() => PORTAL_COPY[this.store.lang()]);
  protected readonly media = LANDING_MEDIA;
  protected readonly booking = inject(DemoBookingService);

  /** Fondo del hero: asesores atendiendo a un cliente con sus papeles. */
  protected readonly heroPhoto = 'img/features.jpg';

  /**
   * Capturas: `desk` es el portal web (solo existe en inglés, igual en los dos idiomas) y `app` la app
   * nativa de iPhone (en español), tomada del simulador con sus datos de muestra.
   */
  protected readonly shots = computed(() => ({
    desk: (key: string) => `img/portal/desk-${key}.jpg`,
    app: (key: string) => `img/portal/app-${key}.jpg`,
  }));

  /** Módulo de la app que se ve en el teléfono, según cuánto se ha bajado por la sección pegajosa. */
  protected readonly active = signal(0);

  /** Muestras de marca en la tarjeta "Con el logo y los colores de tu oficina". */
  protected readonly brandTones = ['#057BC1', '#0F766E', '#7C3AED', '#B45309'];

  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(this.p().metaTitle));

    // Cada bloque con data-reveal aparece (sube y se aclara) la primera vez que entra en pantalla, y en la
    // sección de la app el avance del scroll decide qué módulo se ve. Los elementos se buscan en el
    // documento en cada revisión: la hidratación cambia los nodos del prerender, y un observer creado al
    // inicio se quedaba mirando elementos ya retirados.
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      let frame = 0;
      const reveal = () => {
        const limit = window.innerHeight * 0.92;
        document
          .querySelectorAll<HTMLElement>('app-client-portal-page [data-reveal]:not(.is-in)')
          .forEach((el) => {
            if (el.getBoundingClientRect().top < limit) el.classList.add('is-in');
          });
      };
      const track = () => {
        const el = document.querySelector<HTMLElement>('app-client-portal-page .pp-track');
        if (!el) return;
        const r = el.getBoundingClientRect();
        const total = r.height - window.innerHeight;
        const progress = total > 0 ? Math.min(Math.max(-r.top / total, 0), 0.9999) : 0;
        const i = Math.floor(progress * this.p().app.modules.length);
        if (i !== this.active()) this.active.set(i);
      };
      const check = () => {
        frame = 0;
        reveal();
        track();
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

  /** Índice de módulos: baja hasta el punto de la sección donde se ve ese módulo. */
  protected goToModule(i: number): void {
    const el = document.querySelector<HTMLElement>('app-client-portal-page .pp-track');
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight;
    const n = this.p().app.modules.length;
    const top = el.getBoundingClientRect().top + window.scrollY + total * ((i + 0.5) / n);
    window.scrollTo({ top, behavior: 'smooth' });
  }

  protected scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
