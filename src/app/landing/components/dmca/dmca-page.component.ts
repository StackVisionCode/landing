import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { platformDmcaAgent } from '@core/config/platform-runtime';
import { TranslationStore } from '@core/i18n/translation.store';

/**
 * PC-10 (D-77): página pública /dmca. El proceso es fijo; los datos del agente salen de la consola
 * (PlatformSettings). Sin agente cargado no se publica nada inventado.
 */
@Component({
  selector: 'app-dmca-page',
  imports: [RouterLink],
  templateUrl: './dmca-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DmcaPageComponent {
  protected readonly c = inject(TranslationStore).c;
  protected readonly agent = platformDmcaAgent();
}
