import { CUSTOM_ELEMENTS_SCHEMA, Component, computed, inject, input } from '@angular/core';
import type { AccountPausedCapability } from '@core/account/account-subscription.models';
import { TranslationStore } from '@core/i18n/translation.store';

/**
 * Aviso de lo que el plan da y TaxOffix tiene en pausa (D-5: Enterprise sin la app del CRM). Vuelve solo y
 * el precio no cambia. Sin nada en pausa no se pinta.
 */
@Component({
  selector: 'app-paused-notice',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (text(); as message) {
      <div role="status" data-paused-notice
        class="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
        <ion-icon name="pause-circle-outline" class="mt-0.5 shrink-0 text-lg" aria-hidden="true"></ion-icon>
        <p class="min-w-0">{{ message }}</p>
      </div>
    }
  `,
})
export class PausedNoticeComponent {
  private readonly i18n = inject(TranslationStore);
  readonly capabilities = input<AccountPausedCapability[] | null | undefined>(null);

  protected readonly text = computed(() => {
    const list = this.capabilities() ?? [];
    if (list.length === 0) return null;
    const lang = this.i18n.lang();
    const names = list.map(item => (lang === 'en' ? item.nameEn : item.nameEs)).join(', ');
    return this.i18n.t().accPausedNotice.replace('{names}', names);
  });
}
