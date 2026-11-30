import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SITE_CONFIG } from '@core/config/site-config';
import { PlanResponse } from './plans.models';
import { PublicAddOn } from './addons.models';

/** Catálogo público de planes para la landing — GET /plans, anónimo. */
@Injectable({ providedIn: 'root' })
export class PlansService {
  private readonly http = inject(HttpClient);

  /** `live`: va al servidor aunque el HTML prerenderizado traiga la respuesta guardada en el build. */
  getPlans(live = false): Observable<PlanResponse[]> {
    return this.http.get<PlanResponse[]>(`${SITE_CONFIG.apiUrl}/plans`, live ? { transferCache: false } : {});
  }

  /** Add-ons a la venta sobre algún plan a la venta — GET /addons/public, anónimo. */
  getPublicAddOns(): Observable<PublicAddOn[] | null> {
    return this.http.get<PublicAddOn[] | null>(`${SITE_CONFIG.apiUrl}/addons/public`);
  }
}
