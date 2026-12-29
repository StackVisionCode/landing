import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PLATFORM_BRAND } from '@core/config/site-config';
import { LEGAL_COPY } from '@core/i18n/legal-copy';
import { TranslationStore } from '@core/i18n/translation.store';
import { LegalHistory, LegalVersion, legalDay, legalTitle } from '@core/legal/legal.model';
import { LegalService } from '@core/legal/legal.service';
import { LegalShellComponent } from './legal-shell.component';
import { LegalPageState, LegalStateComponent } from './legal-state.component';

/** Todas las versiones de un documento (/legal/:slug/history), la más nueva primero. */
@Component({
  selector: 'app-legal-history',
  imports: [RouterLink, LegalShellComponent, LegalStateComponent],
  template: `
    <app-legal-shell>
      @if (state() !== 'ready') {
        <app-legal-state [state]="state()" (retry)="load()" />
      } @else {
        <div class="mx-auto max-w-3xl">
          <h1 class="font-display text-3xl font-semibold tracking-[-0.03em]">{{ heading() }}</h1>
          <ul class="mt-8 divide-y divide-line rounded-2xl bg-white px-5 ring-1 ring-line sm:px-7">
            @for (row of rows(); track row.version) {
              <li>
                <a [routerLink]="['/legal', slug, row.version]" class="group flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-4">
                  <span class="font-semibold group-hover:text-star">{{ c().version(row.version) }}</span>
                  <span class="flex items-center gap-3 text-sm text-muted">
                    {{ row.period }}
                    @if (row.isCurrent) {
                      <span class="rounded-full bg-lime/40 px-2.5 py-0.5 text-xs font-semibold text-twilight">{{ c().inEffectNow }}</span>
                    }
                  </span>
                </a>
              </li>
            }
          </ul>
        </div>
      }
    </app-legal-shell>
  `,
})
export class LegalHistoryComponent {
  private readonly legal = inject(LegalService);
  private readonly store = inject(TranslationStore);
  protected readonly slug = inject(ActivatedRoute).snapshot.paramMap.get('slug') ?? '';
  protected readonly c = computed(() => LEGAL_COPY[this.store.lang()]);

  protected readonly state = signal<LegalPageState>('loading');
  private readonly history = signal<LegalHistory | null>(null);

  protected readonly heading = computed(() => {
    const history = this.history();
    return history ? this.c().versionsOf(legalTitle(history.document, this.store.lang())) : this.c().center;
  });
  protected readonly rows = computed(() => {
    const history = this.history();
    return (history?.versions ?? []).map(version => ({
      version: version.version,
      isCurrent: version.version === history?.document.current?.version,
      period: this.period(version),
    }));
  });

  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(`${this.heading()} - ${PLATFORM_BRAND}`));
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.legal.history(this.slug).subscribe({
      next: history => {
        this.history.set(history);
        this.state.set('ready');
      },
      error: (error: HttpErrorResponse) => this.state.set(error.status === 404 ? 'not-found' : 'error'),
    });
  }

  private period({ effectiveFromUtc, effectiveUntilUtc }: LegalVersion): string {
    const lang = this.store.lang();
    const from = legalDay(effectiveFromUtc, lang);
    if (effectiveUntilUtc) return this.c().period(from, legalDay(effectiveUntilUtc, lang));
    return Date.parse(effectiveFromUtc) > Date.now() ? this.c().effectiveOn(from) : this.c().inEffectSince(from);
  }
}
