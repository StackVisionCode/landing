import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  InjectionToken,
  OnDestroy,
  afterNextRender,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { TurnstileWidget } from '@core/public-booking/turnstile.loader';

/** Widget de Cloudflare para Auth; las pruebas lo cambian por uno que no carga el script. */
export interface AuthBotWidget {
  mount(container: HTMLElement, siteKey: string, action: string, language: string): Promise<void>;
  next(): Promise<string | null>;
  reset(): void;
  destroy(): void;
}

export const AUTH_BOT_WIDGET_FACTORY = new InjectionToken<() => AuthBotWidget>(
  'AUTH_BOT_WIDGET_FACTORY',
  {
    providedIn: 'root',
    factory: () => () => {
      const widget = new TurnstileWidget();
      return {
        mount: (container, siteKey, action, language) =>
          widget.mount(container, siteKey, undefined, language, action),
        next: () => widget.next(),
        reset: () => widget.reset(),
        destroy: () => widget.destroy(),
      };
    },
  },
);

/**
 * SP-27 (D-97): el reto anti-bots del alta y del login. Emite cada token nuevo; tras usarlo, `reset()`
 * pide otro (el token sirve una vez).
 */
@Component({
  selector: 'app-bot-check',
  // El marco redondeado tapa el borde recto de Cloudflare (`-m-px`); se pinta cuando el widget ya está.
  template: `
    <div class="overflow-hidden rounded-xl border border-transparent leading-[0] has-[input]:border-line">
      <div #host class="-m-px min-h-[65px]" data-testid="auth-bot-check"></div>
    </div>
  `,
  // En línea, el espaciado del formulario no lo separa del campo de arriba.
  host: { class: 'block w-full' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BotCheckComponent implements OnDestroy {
  readonly siteKey = input.required<string>();
  readonly action = input.required<string>();
  readonly lang = input<string>('en');
  readonly tokenChange = output<string | null>();

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly widget = inject(AUTH_BOT_WIDGET_FACTORY)();
  private destroyed = false;

  constructor() {
    afterNextRender(() => void this.mount());
  }

  reset(): void {
    this.widget.reset();
    this.tokenChange.emit(null);
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.widget.destroy();
  }

  private async mount(): Promise<void> {
    try {
      await this.widget.mount(
        this.host().nativeElement,
        this.siteKey(),
        this.action(),
        this.lang(),
      );
    } catch {
      return;
    }
    await this.listen();
  }

  /** Cada token que entrega Cloudflare (al resolver y tras cada `reset`). */
  private async listen(): Promise<void> {
    while (!this.destroyed) {
      const token = await this.widget.next();
      if (this.destroyed) return;
      if (token) this.tokenChange.emit(token);
    }
  }
}
