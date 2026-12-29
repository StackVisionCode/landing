import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { PLATFORM_BRAND } from '@core/config/site-config';
import { LEGAL_COPY } from '@core/i18n/legal-copy';
import { TranslationStore } from '@core/i18n/translation.store';
import { LegalDocument, legalDay, legalTitle } from '@core/legal/legal.model';
import { LegalService } from '@core/legal/legal.service';
import { LegalShellComponent } from './legal-shell.component';
import { LegalPageState, LegalStateComponent } from './legal-state.component';

const AUDIENCES = ['Offices', 'Clients', 'Everyone'] as const;

/** Índice del centro legal (/legal): cada documento, en el grupo de a quién le toca. */
@Component({
  selector: 'app-legal-index',
  imports: [RouterLink, LegalShellComponent, LegalStateComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <app-legal-shell>
      <h1 class="font-display text-3xl font-semibold tracking-[-0.03em] sm:text-[40px]">{{ c().center }}</h1>
      <p class="mt-3 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{{ c().intro }}</p>

      @if (state() !== 'ready') {
        <app-legal-state [state]="state()" (retry)="load()" />
      } @else {
        <div class="mt-10 grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
          @for (group of groups(); track group.audience) {
            <section class="rounded-2xl bg-white p-5 ring-1 ring-line sm:p-6" [attr.data-role]="'legal-group-' + group.audience">
              <h2 class="text-sm font-semibold text-muted">{{ c().audience[group.audience] }}</h2>
              <ul class="mt-3 divide-y divide-line">
                @for (row of group.rows; track row.slug) {
                  <li>
                    <a [routerLink]="row.link" class="group flex items-center justify-between gap-3 py-3.5">
                      <span class="min-w-0">
                        <span class="block font-semibold group-hover:text-star">{{ row.title }}</span>
                        <span class="mt-0.5 block text-sm text-muted">{{ row.detail }}</span>
                      </span>
                      <ion-icon name="chevron-forward-outline" class="shrink-0 text-star" aria-hidden="true"></ion-icon>
                    </a>
                  </li>
                }
              </ul>
            </section>
          } @empty {
            <p class="text-muted">{{ c().empty }}</p>
          }
        </div>
      }
    </app-legal-shell>
  `,
})
export class LegalIndexComponent {
  private readonly legal = inject(LegalService);
  private readonly store = inject(TranslationStore);
  protected readonly c = computed(() => LEGAL_COPY[this.store.lang()]);

  protected readonly state = signal<LegalPageState>('loading');
  private readonly documents = signal<LegalDocument[]>([]);
  protected readonly groups = computed(() =>
    AUDIENCES.map(audience => ({
      audience,
      rows: this.documents()
        .filter(document => document.audience === audience)
        .map(document => this.row(document)),
    })).filter(group => group.rows.length > 0),
  );

  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(`${this.c().center} - ${PLATFORM_BRAND}`));
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.legal.documents().subscribe({
      next: documents => {
        this.documents.set(documents);
        this.state.set('ready');
      },
      error: () => this.state.set('error'),
    });
  }

  // Un documento nuevo que aún no rige lleva a la versión anunciada.
  private row(document: LegalDocument) {
    const { slug, current, next } = document;
    const lang = this.store.lang();
    return {
      slug,
      title: legalTitle(document, lang),
      link: current || !next ? ['/legal', slug] : ['/legal', slug, next.version],
      detail: current
        ? this.c().inEffectSince(legalDay(current.effectiveFromUtc, lang))
        : next
          ? this.c().effectiveOn(legalDay(next.effectiveFromUtc, lang))
          : '',
    };
  }
}
