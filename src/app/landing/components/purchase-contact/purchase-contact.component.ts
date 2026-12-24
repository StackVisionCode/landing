import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { platformContact, platformSupportEmail } from '@core/config/platform-runtime';
import { PLATFORM_BRAND } from '@core/config/site-config';
import { TranslationStore } from '@core/i18n/translation.store';

/** TEMPORAL: reemplaza a /register mientras PURCHASE_BY_CONTACT esté activo (site-config). */
@Component({
  selector: 'app-purchase-contact',
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './purchase-contact.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PurchaseContactComponent {
  protected readonly t = inject(TranslationStore).t;
  protected readonly brand = PLATFORM_BRAND;
  /** Teléfono y correo publicados en la consola; sin correo publicado, el de soporte. */
  protected readonly contact = platformContact();
  protected readonly email = this.contact.email ?? platformSupportEmail();
}
