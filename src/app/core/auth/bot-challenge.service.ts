import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, shareReplay } from 'rxjs';
import { SITE_CONFIG } from '@core/config/site-config';

/** GET /auth/bot-challenge: si el reto (Turnstile) está encendido y su clave pública. */
export interface BotChallengeConfig {
  readonly enabled: boolean;
  readonly siteKey: string | null;
  readonly action: string | null;
}

/** Código del 400 cuando Auth pide el reto (alta siempre; login tras 3 fallos). */
export const BOT_CHALLENGE_REQUIRED = 'Auth.CaptchaRequired';
/** Cloudflare no respondió: se reintenta en un momento. */
export const BOT_CHALLENGE_UNAVAILABLE = 'Auth.CaptchaUnavailable';

const DISABLED: BotChallengeConfig = { enabled: false, siteKey: null, action: null };

/** SP-27 (D-97): configuración del reto anti-bots de Auth; se pide una vez por carga. */
@Injectable({ providedIn: 'root' })
export class BotChallengeService {
  private readonly http = inject(HttpClient);
  private cached: Observable<BotChallengeConfig> | null = null;

  config(): Observable<BotChallengeConfig> {
    this.cached ??= this.http
      .get<BotChallengeConfig>(`${SITE_CONFIG.apiUrl}/auth/bot-challenge`)
      .pipe(
        // Sin respuesta no se muestra el reto y se vuelve a pedir la próxima vez.
        catchError(() => {
          this.cached = null;
          return of(DISABLED);
        }),
        shareReplay(1),
      );
    return this.cached;
  }
}
