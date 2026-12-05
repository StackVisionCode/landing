import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TranslationStore } from '@core/i18n/translation.store';
import { LANDING_MEDIA } from '@landing/landing-media';

/** Por debajo de este ancho se usa el video vertical (celular). */
const MOBILE_QUERY = '(max-width: 639px)';

/**
 * Video de producto, justo después del hero. Ocupa todo el ancho de la sección, sin marco. No se
 * descarga hasta que la sección se acerca a la pantalla; al entrar en vista se reproduce solo (en
 * silencio, que es lo único que el navegador permite sin un clic) y se pausa al salir. Botones para
 * activar el sonido y para pausar. Hay un video por idioma, horizontal para escritorio y vertical
 * para celular.
 */
@Component({
  selector: 'app-product-video',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './product-video.component.html',
  styleUrl: './product-video.component.css',
})
export class ProductVideoComponent {
  private readonly store = inject(TranslationStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly player = viewChild<ElementRef<HTMLVideoElement>>('player');

  protected readonly t = this.store.c;
  protected readonly mobile = signal(false);
  /** La sección ya estuvo cerca de la pantalla: a partir de ahí se carga el video. */
  protected readonly near = signal(false);
  /** La sección está en vista (más de un tercio visible). */
  protected readonly inView = signal(false);
  /** Ya entró en vista una vez: la animación de entrada no se repite. */
  protected readonly revealed = signal(false);
  protected readonly paused = signal(false);
  protected readonly muted = signal(true);

  protected readonly video = computed(() => {
    const set = LANDING_MEDIA.productVideo[this.store.lang()];
    return this.mobile() ? { src: set.mobile, poster: set.mobilePoster } : { src: set.web, poster: set.webPoster };
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const query = window.matchMedia?.(MOBILE_QUERY);
      if (query) {
        this.mobile.set(query.matches);
        const onChange = (event: MediaQueryListEvent) => this.mobile.set(event.matches);
        query.addEventListener('change', onChange);
        destroyRef.onDestroy(() => query.removeEventListener('change', onChange));
      }

      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      if (reduceMotion) this.paused.set(true);

      if (typeof IntersectionObserver === 'undefined') {
        this.near.set(true);
        this.inView.set(true);
        this.revealed.set(true);
        return;
      }
      const section = this.host.nativeElement;
      const nearObserver = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            this.near.set(true);
            nearObserver.disconnect();
          }
        },
        { rootMargin: '600px 0px' },
      );
      const viewObserver = new IntersectionObserver(
        ([entry]) => {
          this.inView.set(entry.isIntersecting);
          if (entry.isIntersecting) this.revealed.set(true);
        },
        { threshold: 0.35 },
      );
      nearObserver.observe(section);
      viewObserver.observe(section);
      destroyRef.onDestroy(() => {
        nearObserver.disconnect();
        viewObserver.disconnect();
      });
    });

    // Reproduce en vista y pausa fuera de ella (también al cambiar de idioma o de ancho, que cambia el src).
    effect(() => {
      const el = this.player()?.nativeElement;
      this.video();
      if (!el) return;
      el.muted = this.muted();
      if (this.inView() && !this.paused()) {
        el.play().catch(() => {
          // El navegador bloqueó la reproducción con sonido: se vuelve a silencio y se reintenta.
          if (!el.muted) {
            this.muted.set(true);
          } else {
            this.paused.set(true);
          }
        });
      } else {
        el.pause();
      }
    });
  }

  protected togglePause(): void {
    this.paused.update((p) => !p);
  }

  protected toggleSound(): void {
    this.muted.update((m) => !m);
    // Activar el sonido cuenta como gesto del usuario: si estaba en pausa, que siga.
    if (!this.muted()) this.paused.set(false);
  }
}
