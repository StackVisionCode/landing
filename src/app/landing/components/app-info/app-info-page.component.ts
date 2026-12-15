import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { platformContact, platformSalesEmail, platformSupportEmail } from '@core/config/platform-runtime';
import { PLATFORM_BRAND, PLATFORM_LEGAL_NAME } from '@core/config/site-config';
import { APP_INFO_COPY } from '@core/i18n/app-info-copy';
import { TranslationStore } from '@core/i18n/translation.store';

/** Ayuda (/support) y privacidad (/app-privacy) de la app del cliente. `page` llega por route data. */
@Component({
  selector: 'app-info-page',
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './app-info-page.component.html',
})
export class AppInfoPageComponent {
  protected readonly brand = PLATFORM_BRAND;
  protected readonly legalName = PLATFORM_LEGAL_NAME;
  protected readonly contact = platformContact();
  protected readonly addressLine = [this.contact.street, this.contact.cityLine].filter(Boolean).join(', ');
  /** Correos publicados en la consola (System → Platform brand). Los que no están no se pintan. */
  protected readonly emails = computed(() =>
    [
      { label: this.c().emailSupport, email: platformSupportEmail() },
      { label: this.c().emailGeneral, email: this.contact.email },
      { label: this.c().emailSales, email: platformSalesEmail() },
    ].filter((row) => row.email),
  );
  protected readonly year = new Date().getFullYear();
  protected readonly store = inject(TranslationStore);
  protected readonly isSupport = inject(ActivatedRoute).snapshot.data['page'] === 'support';
  protected readonly c = computed(() => APP_INFO_COPY[this.store.lang()]);
  protected readonly page = computed(() => (this.isSupport ? this.c().support : this.c().privacy));

  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(`${this.page().title} - ${PLATFORM_BRAND}`));
  }
}
