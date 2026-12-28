import { CUSTOM_ELEMENTS_SCHEMA, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AccountTermsService } from '@core/account/account-terms.service';
import { apiErrorCode } from '@core/http/api-error';
import { AccountSessionStore } from '@core/auth/account-session.store';
import { TranslationStore } from '@core/i18n/translation.store';
import { LEGAL_LOCALES, LegalAgreement, LegalDocument } from '@core/legal/legal.model';
import { LegalService } from '@core/legal/legal.service';
import { LegalAgreementComponent } from '@shared/ui/legal-agreement.component';

/**
 * Gate de términos del Account del landing. El backend bloquea con 409 `Terms.NotAccepted` toda
 * request autenticada cuando el tenant no aceptó la versión vigente del ToS; esta pantalla deja al
 * admin aceptar sin salir del landing. Mismo patrón que `TermsPageComponent` del CRM, versión
 * mínima (sin visor inline: cada enlace abre su documento en una pestaña nueva).
 */
@Component({
  selector: 'app-account-accept-terms',
  imports: [LegalAgreementComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <section class="mx-auto flex min-h-[80vh] max-w-2xl flex-col justify-center px-6 py-10">
      <div class="rounded-2xl border border-line bg-white p-8 shadow-sm">
        <h1 class="text-2xl font-semibold tracking-tight text-twilight">{{ t().accTermsTitle }}</h1>
        <p class="mt-2 text-[14px] text-muted">{{ t().accTermsSubtitle }}</p>

        @if (documents().length) {
          <label class="mt-6 flex items-start gap-3 cursor-pointer rounded-xl border border-line bg-sand/40 p-4">
            <input type="checkbox" class="mt-1 h-4 w-4 shrink-0 rounded border-line accent-star"
              [checked]="agreed()" (change)="toggle()" />
            <app-legal-agreement class="text-[13px] leading-relaxed text-twilight"
              [prefix]="t().accTermsCheckboxLabel" [documents]="documents()" />
          </label>
        } @else if (loadFailed()) {
          <p role="alert" class="mt-6 text-[13px] text-twilight">
            {{ t().accTermsLoadError }}
            <button type="button" (click)="load()" class="font-semibold text-star underline underline-offset-2">{{ t().accTermsTryAgain }}</button>
          </p>
        }

        @if (formError(); as error) {
          <p role="alert" class="mt-3 rounded-lg border border-twilight/30 bg-sand px-3 py-2 text-[13px] font-medium text-twilight">
            {{ error }}
          </p>
        }

        <div class="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" (click)="accept()" [disabled]="!canAccept()"
            class="rounded-lg bg-twilight px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-star disabled:opacity-60">
            {{ submitting() ? t().accTermsSubmitting : t().accTermsAccept }}
          </button>
          <button type="button" (click)="signOut()" [disabled]="submitting()"
            class="text-[13px] font-semibold text-muted hover:text-twilight disabled:opacity-60">
            {{ t().accTermsSignOut }}
          </button>
        </div>
      </div>
    </section>
  `,
})
export class AccountAcceptTermsComponent {
  private readonly terms = inject(AccountTermsService);
  private readonly legal = inject(LegalService);
  private readonly session = inject(AccountSessionStore);
  private readonly router = inject(Router);
  private readonly i18n = inject(TranslationStore);

  readonly t = this.i18n.t;
  readonly agreed = signal(false);
  readonly submitting = signal(false);
  readonly formError = signal<string | null>(null);

  /** Lo que falta por aceptar. */
  readonly documents = signal<LegalAgreement[]>([]);
  readonly loadFailed = signal(false);
  private readonly library = signal<LegalDocument[]>([]);

  readonly canAccept = computed(() => this.agreed() && !this.submitting() && this.documents().length > 0);

  constructor() {
    this.load();
  }

  load(): void {
    this.loadFailed.set(false);
    forkJoin([this.terms.status(), this.legal.documents()]).subscribe({
      next: ([status, library]) => {
        this.library.set(library);
        this.documents.set(status.documents.filter(document => !document.accepted));
      },
      error: () => this.loadFailed.set(true),
    });
  }

  toggle(): void {
    this.agreed.update(v => !v);
    if (this.agreed()) this.formError.set(null);
  }

  accept(): void {
    if (!this.agreed()) {
      this.formError.set(this.t().accTermsNeedsAgreement);
      return;
    }
    this.submitting.set(true);
    this.formError.set(null);
    const shown = this.documents().map(document => document.termsVersionId);
    this.terms.accept(shown, this.shownLocale(shown)).subscribe({
      next: () => {
        this.submitting.set(false);
        // Hard reload: el store conservó `me = null` cuando el /auth/me del login devolvió 409. Con la
        // aceptación grabada el backend ya responde /me correctamente — recargar la raíz del Account
        // vuelve a correr `restore()` y arma el perfil completo. Un router.navigate reutilizaría el
        // store cacheado y el guard volvería a mandar al gate de términos.
        window.location.assign('/account');
      },
      error: (error: unknown) => {
        this.submitting.set(false);
        // Cambió uno mientras leía: se enseña el nuevo y se vuelve a pedir la casilla.
        const changed = apiErrorCode(error) === 'Terms.VersionChanged';
        this.formError.set(changed ? this.t().accTermsChanged : this.t().accTermsError);
        if (!changed) return;
        this.agreed.set(false);
        this.load();
      },
    });
  }

  /** El idioma en que se pudieron leer todos: en español solo si todos están publicados en español. */
  private shownLocale(termsVersionIds: readonly string[]): string {
    const locale = LEGAL_LOCALES[this.i18n.lang()];
    const published = this.library().filter(
      ({ current }) => current && termsVersionIds.includes(current.termsVersionId) && current.locales.includes(locale),
    );
    return published.length === termsVersionIds.length ? locale : LEGAL_LOCALES.en;
  }

  signOut(): void {
    this.session.logout().subscribe(() => {
      void this.router.navigate(['/account/sign-in']);
    });
  }
}
