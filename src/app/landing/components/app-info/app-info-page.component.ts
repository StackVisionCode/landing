import { DOCUMENT } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { platformContact, platformSalesEmail, platformSupportEmail } from '@core/config/platform-runtime';
import { PLATFORM_BRAND, PLATFORM_LEGAL_NAME, SITE_CONFIG, officeWorkspaceUrl } from '@core/config/site-config';
import { APP_INFO_COPY } from '@core/i18n/app-info-copy';
import { TranslationStore } from '@core/i18n/translation.store';

type AppInfoPage = 'support' | 'privacy' | 'data';

/** Página del portal de la oficina donde se pide, con o sin cuenta. */
const YOUR_DATA_PATH = '/portal/client/auth/your-data';

/** `Rivera`, `rivera.taxoffix.io` o la dirección completa → `rivera`; null si no es una dirección de oficina. */
export function officeSlug(typed: string, suffix: string): string | null {
  const host = typed
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split(/[/?#:]/)[0];
  const slug = host.endsWith(suffix) ? host.slice(0, -suffix.length) : host;
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug) ? slug : null;
}

/**
 * Páginas para clientes: ayuda (/support), privacidad de la app (/app-privacy) y cómo pedir los datos o su
 * borrado (/your-data). `page` llega por route data.
 */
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
  private readonly document = inject(DOCUMENT);
  private readonly kind = inject(ActivatedRoute).snapshot.data['page'] as AppInfoPage;
  protected readonly isSupport = this.kind === 'support';
  protected readonly isData = this.kind === 'data';
  protected readonly officeSuffix = SITE_CONFIG.subdomainSuffix;
  protected readonly office = signal('');
  protected readonly officeInvalid = signal(false);
  protected readonly c = computed(() => APP_INFO_COPY[this.store.lang()]);
  protected readonly page = computed(() => this.c()[this.kind]);
  protected readonly links = computed(() =>
    [
      { kind: 'support', path: '/support', label: this.c().supportLink },
      { kind: 'privacy', path: '/app-privacy', label: this.c().privacyLink },
      { kind: 'data', path: '/your-data', label: this.c().dataLink },
    ].filter((link) => link.kind !== this.kind),
  );

  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(`${this.page().title} - ${PLATFORM_BRAND}`));
  }

  protected openOffice(): void {
    const slug = officeSlug(this.office(), SITE_CONFIG.subdomainSuffix);
    this.officeInvalid.set(slug === null);
    if (slug) this.document.location.assign(officeWorkspaceUrl(slug, YOUR_DATA_PATH));
  }
}
