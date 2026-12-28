import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LEGAL_COPY } from '@core/i18n/legal-copy';
import { TranslationStore } from '@core/i18n/translation.store';
import { InfinityLoaderComponent } from '@shared/infinity-loader/infinity-loader.component';

export type LegalPageState = 'loading' | 'ready' | 'error' | 'not-found';

/** Lo que se ve mientras una página legal no tiene nada que mostrar. */
@Component({
  selector: 'app-legal-state',
  imports: [RouterLink, InfinityLoaderComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="flex flex-col items-center justify-center gap-4 py-24 text-center text-sm text-muted">
      @switch (state()) {
        @case ('loading') {
          <app-infinity-loader size="md" />
          <p>{{ c().loading }}</p>
        }
        @case ('not-found') {
          <p class="max-w-sm" data-role="legal-not-found">{{ c().notFound }}</p>
          <a routerLink="/legal" class="font-semibold text-star underline underline-offset-2">{{ c().allDocuments }}</a>
        }
        @case ('error') {
          <ion-icon name="alert-circle-outline" class="text-4xl text-star" aria-hidden="true"></ion-icon>
          <p class="max-w-sm" role="alert">{{ c().error }}</p>
          <button
            type="button"
            (click)="retry.emit()"
            data-role="legal-retry"
            class="rounded-xl bg-star px-5 py-2.5 font-semibold text-white transition hover:bg-twilight"
          >
            {{ c().tryAgain }}
          </button>
        }
      }
    </div>
  `,
})
export class LegalStateComponent {
  readonly state = input.required<LegalPageState>();
  readonly retry = output<void>();

  private readonly store = inject(TranslationStore);
  protected readonly c = computed(() => LEGAL_COPY[this.store.lang()]);
}
