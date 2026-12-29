import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PLATFORM_BRAND, PLATFORM_LEGAL_NAME } from '@core/config/site-config';
import { LEGAL_COPY } from '@core/i18n/legal-copy';
import { TranslationStore } from '@core/i18n/translation.store';
import { BackToTopComponent } from '@landing/ui/back-to-top/back-to-top.component';

/** Marco de las páginas del centro legal: cabecera con cambio de idioma y pie. */
@Component({
  selector: 'app-legal-shell',
  imports: [BackToTopComponent, RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="flex min-h-screen flex-col bg-cream font-sans text-twilight" [attr.lang]="store.lang()">
      <header class="sticky top-0 z-10 border-b border-line bg-white/95 backdrop-blur-sm">
        <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div class="flex min-w-0 items-center gap-4">
            <a routerLink="/"><img src="brand/taxoffix-logo.svg" [alt]="brand" class="h-7 w-auto" /></a>
            <a routerLink="/legal" class="truncate border-l border-line pl-4 text-sm font-semibold text-muted hover:text-twilight">
              {{ c().center }}
            </a>
          </div>
          <button
            type="button"
            (click)="store.toggle()"
            data-role="legal-language"
            class="min-h-11 shrink-0 px-2 text-sm font-semibold text-star hover:text-twilight"
          >
            {{ c().switchLang }}
          </button>
        </div>
      </header>

      <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14"><ng-content /></main>

      <footer class="border-t border-line bg-white">
        <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted sm:flex-row sm:pl-6 sm:pr-24">
          <p>© {{ year }} {{ legalName }}</p>
          <a routerLink="/legal" class="font-semibold text-star hover:text-twilight">{{ c().allDocuments }}</a>
        </div>
      </footer>
      <app-back-to-top />
    </div>
  `,
})
export class LegalShellComponent {
  protected readonly brand = PLATFORM_BRAND;
  protected readonly legalName = PLATFORM_LEGAL_NAME;
  protected readonly year = new Date().getFullYear();
  protected readonly store = inject(TranslationStore);
  protected readonly c = computed(() => LEGAL_COPY[this.store.lang()]);
}
