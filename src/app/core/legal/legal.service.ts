import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SITE_CONFIG } from '@core/config/site-config';
import type { LegalDocument, LegalHistory, LegalText } from './legal.model';

/** Lectura del centro legal público. Publicar es de la consola. */
@Injectable({ providedIn: 'root' })
export class LegalService {
  private readonly http = inject(HttpClient);
  private readonly base = `${SITE_CONFIG.apiUrl}/auth/legal`;

  documents(): Observable<LegalDocument[]> {
    return this.http.get<LegalDocument[]>(this.base);
  }

  /** Sin `version`, la vigente. */
  text(slug: string, locale: string, version?: string | null): Observable<LegalText> {
    return this.http.get<LegalText>(this.documentUrl(slug), { params: this.params(locale, version) });
  }

  history(slug: string): Observable<LegalHistory> {
    return this.http.get<LegalHistory>(`${this.documentUrl(slug)}/history`);
  }

  /** El PDF se abre como enlace: el navegador lo descarga con su nombre. */
  pdfUrl(slug: string, locale: string, version: string): string {
    return `${this.documentUrl(slug)}/pdf?${this.params(locale, version)}`;
  }

  private documentUrl(slug: string): string {
    return `${this.base}/documents/${encodeURIComponent(slug)}`;
  }

  private params(locale: string, version?: string | null): HttpParams {
    const params = new HttpParams().set('locale', locale);
    return version ? params.set('version', version) : params;
  }
}
