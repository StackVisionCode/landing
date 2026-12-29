import { Component, computed, inject, input } from '@angular/core';
import { TranslationStore } from '@core/i18n/translation.store';
import { LEGAL_LOCALES, LegalAgreement, legalTitle } from '@core/legal/legal.model';

/** El texto de la casilla: nombra y enlaza cada documento que se acepta. */
@Component({
  selector: 'app-legal-agreement',
  template: `{{ prefix() }}
    @for (part of parts(); track $index) {
      @if (part.slug) {
        <a
          [href]="'/legal/' + part.slug"
          target="_blank"
          rel="noopener"
          class="font-semibold text-star underline underline-offset-2"
          [textContent]="part.text"
        ></a>
      } @else {
        <span [textContent]="part.text"></span>
      }
    }`,
})
export class LegalAgreementComponent {
  readonly prefix = input.required<string>();
  readonly documents = input.required<readonly LegalAgreement[]>();

  private readonly translation = inject(TranslationStore);
  protected readonly parts = computed(() => {
    const lang = this.translation.lang();
    const slugs = this.documents().map(document => document.slug);
    return new Intl.ListFormat(LEGAL_LOCALES[lang], { type: 'conjunction' })
      .formatToParts(this.documents().map(document => legalTitle(document, lang)))
      .map(part => ({ text: part.value, slug: part.type === 'element' ? slugs.shift() : undefined }));
  });
}
