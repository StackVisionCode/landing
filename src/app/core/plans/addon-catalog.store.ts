import { Injectable, inject, signal } from '@angular/core';
import { PlansService } from './plans.service';
import type { PublicAddOn } from './addons.models';

/** Add-ons públicos, cargados una vez para la landing. Un backend anterior sin el endpoint deja la lista vacía. */
@Injectable({ providedIn: 'root' })
export class AddOnCatalogStore {
  private readonly plansService = inject(PlansService);
  private requested = false;

  readonly addOns = signal<PublicAddOn[]>([]);
  readonly isLoading = signal(false);
  readonly hasError = signal(false);

  load(force = false): void {
    if (this.requested && !force) return;
    this.requested = true;
    this.isLoading.set(true);
    this.hasError.set(false);
    this.plansService.getPublicAddOns().subscribe({
      next: (addOns) => {
        this.addOns.set(Array.isArray(addOns) ? addOns : []);
        this.isLoading.set(false);
      },
      error: () => {
        this.hasError.set(true);
        this.isLoading.set(false);
      },
    });
  }
}
