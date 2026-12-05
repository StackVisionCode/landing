import { Injectable, signal } from '@angular/core';

/** Ciclo Monthly / Annual compartido: la grilla de precios y los add-ons muestran siempre el mismo. */
@Injectable({ providedIn: 'root' })
export class BillingCycleStore {
  readonly isAnnual = signal(false);

  setAnnual(annual: boolean): void {
    this.isAnnual.set(annual);
  }
}
