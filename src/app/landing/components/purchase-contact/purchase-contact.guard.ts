import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { PURCHASE_BY_CONTACT } from '@core/config/site-config';

/**
 * Compras nuevas -> página de contacto. Los enlaces de correo de quien ya empezó siguen al registro:
 * `token` (ya pagó y completa su cuenta) y `r` (reanuda un pago fallido).
 */
export const purchaseByContactGuard: CanMatchFn = () => {
  const params = inject(Router).currentNavigation()?.extractedUrl.queryParamMap;
  return PURCHASE_BY_CONTACT && !params?.get('token') && !params?.get('r');
};
