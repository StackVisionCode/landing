import { Component, CUSTOM_ELEMENTS_SCHEMA, DOCUMENT, DestroyRef, afterNextRender, inject, signal } from '@angular/core';
import { TranslationStore } from '@core/i18n/translation.store';

/** Píxeles bajados a partir de los cuales vale la pena ofrecer volver. */
const SHOW_AFTER = 400;

/** Botón translúcido que aparece al bajar y devuelve al principio de la página. */
@Component({
  selector: 'app-back-to-top',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <button
      type="button"
      (click)="goUp()"
      [attr.aria-label]="t().backToTop"
      [class]="visible() ? 'opacity-100' : 'invisible translate-y-2 opacity-0'"
      class="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-30 grid h-11 w-11 place-items-center rounded-full border border-twilight/15 bg-white/60 text-xl text-twilight shadow-[0_4px_16px_rgba(18,48,74,0.18)] backdrop-blur-md transition-all duration-200 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star focus-visible:ring-offset-2 motion-reduce:transition-none sm:bottom-6 sm:right-6 sm:h-12 sm:w-12 print:hidden"
    >
      <ion-icon name="arrow-up-outline" aria-hidden="true"></ion-icon>
    </button>
  `,
})
export class BackToTopComponent {
  protected readonly t = inject(TranslationStore).c;
  protected readonly visible = signal(false);
  private readonly document = inject(DOCUMENT);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const onScroll = () => this.visible.set(window.scrollY > SHOW_AFTER);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      destroyRef.onDestroy(() => window.removeEventListener('scroll', onScroll));
    });
  }

  protected goUp(): void {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    // El botón se esconde al llegar: con el teclado se sigue desde la cabecera.
    this.document.querySelector<HTMLElement>('header a')?.focus({ preventScroll: true });
  }
}
