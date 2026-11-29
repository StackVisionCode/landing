import { Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { TranslationStore } from '@core/i18n/translation.store';

/**
 * Funciones en un carrusel de tarjetas del mismo tamaño que se abren al pasar el mouse (cerradas:
 * frase corta y etiquetas; abiertas: detalle y una vista previa de dos filas) y, debajo, los cinco
 * beneficios como etiquetas. El desplazamiento es
 * scroll nativo con snap (funciona con dedo, trackpad y teclado); las flechas y los puntos solo lo
 * mueven. Lleva el id `features` porque es a donde apunta "Funciones" en el navbar.
 */
@Component({
  selector: 'app-benefits',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './benefits.component.html',
})
export class BenefitsComponent {
  protected readonly t = inject(TranslationStore).c;

  /** Primera frase de la descripción: lo que se lee con la tarjeta cerrada. */
  protected lead(desc: string): string {
    const end = desc.indexOf('. ');
    return end === -1 ? desc : desc.slice(0, end + 1);
  }

  /** El resto, que aparece al abrirla. Si la descripción es de una sola frase, se repite entera. */
  protected detail(desc: string): string {
    const end = desc.indexOf('. ');
    return end === -1 ? desc : desc.slice(end + 2);
  }

  private readonly track = viewChild<ElementRef<HTMLElement>>('track');
  protected readonly active = signal(0);
  protected readonly atStart = computed(() => this.active() === 0);
  protected readonly atEnd = signal(false);

  /** Ancho de una tarjeta más su separación, medido en vivo para que valga en cualquier pantalla. */
  private step(): number {
    const el = this.track()?.nativeElement;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) {
      return 0;
    }
    const gap = parseFloat(getComputedStyle(el).columnGap || '0') || 0;
    return first.offsetWidth + gap;
  }

  protected onScroll(): void {
    const el = this.track()?.nativeElement;
    const step = this.step();
    if (!el || !step) {
      return;
    }
    this.active.set(Math.round(el.scrollLeft / step));
    this.atEnd.set(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  }

  protected move(direction: -1 | 1): void {
    this.track()?.nativeElement.scrollBy({ left: direction * this.step(), behavior: 'smooth' });
  }

  protected goTo(index: number): void {
    this.track()?.nativeElement.scrollTo({ left: index * this.step(), behavior: 'smooth' });
  }
}
