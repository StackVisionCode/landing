import { Routes } from '@angular/router';
import { LandingPageComponent } from '@landing/components/landing-page/landing-page.component';
import { RegisterComponent } from '@landing/components/register/register.component';
import { RegisterPaymentReceivedComponent } from '@landing/components/register-payment-received/register-payment-received.component';
import { RegisterCompleteComponent } from '@landing/components/register-complete/register-complete.component';
import { LegalPageComponent } from '@landing/components/legal/legal-page.component';
import { PLATFORM_BRAND } from '@core/config/site-config';
import { demoLeaveGuard } from '@landing/demo-booking.service';
import { purchaseByContactGuard } from '@landing/components/purchase-contact/purchase-contact.guard';

export const routes: Routes = [
  { path: '', component: LandingPageComponent, title: PLATFORM_BRAND },
  {
    // TEMPORAL (PURCHASE_BY_CONTACT en site-config): mientras esté activo, comprar es por teléfono o correo.
    path: 'register',
    canMatch: [purchaseByContactGuard],
    loadComponent: () =>
      import('@landing/components/purchase-contact/purchase-contact.component').then(m => m.PurchaseContactComponent),
    title: `Contact us - ${PLATFORM_BRAND}`,
  },
  { path: 'register', component: RegisterComponent, title: `Crear cuenta - ${PLATFORM_BRAND}` },
  {
    path: 'register/payment-received',
    component: RegisterPaymentReceivedComponent,
    title: `Pago recibido - ${PLATFORM_BRAND}`,
  },
  { path: 'register/complete', component: RegisterCompleteComponent, title: `Completa tu registro - ${PLATFORM_BRAND}` },
  {
    // Portal y app del cliente: página de producto a la que lleva "Conocer el portal". No es /portal porque
    // esa ruta es el portal real en el subdominio de cada oficina.
    path: 'client-portal',
    loadComponent: () =>
      import('@landing/components/client-portal-page/client-portal-page.component').then(m => m.ClientPortalPageComponent),
    title: `Client portal - ${PLATFORM_BRAND}`,
  },
  {
    // Book a live demo: enlace compartible y gestión con el token del correo. Perezosas: no pesan en el home.
    path: 'demo',
    loadComponent: () => import('@landing/public-booking/demo-page.component').then(m => m.DemoPageComponent),
    // Con un horario elegido o datos escritos, pregunta antes de salir (también con Atrás).
    canDeactivate: [demoLeaveGuard],
    title: `Book a live demo - ${PLATFORM_BRAND}`,
  },
  {
    path: 'demo/manage',
    loadComponent: () =>
      import('@landing/public-booking/manage-booking.component').then(m => m.ManageBookingComponent),
    title: `Your demo - ${PLATFORM_BRAND}`,
  },
  {
    // Account (Manage subscription): área autenticada, se carga solo cuando se entra.
    path: 'account',
    loadChildren: () => import('@account/account.routes').then(m => m.ACCOUNT_ROUTES),
  },
  {
    path: 'terms',
    component: LegalPageComponent,
    data: { kind: 'TermsOfService' },
    title: `Terms of Service - ${PLATFORM_BRAND}`,
  },
  {
    path: 'privacy',
    component: LegalPageComponent,
    data: { kind: 'PrivacyPolicy' },
    title: `Privacy Policy - ${PLATFORM_BRAND}`,
  },
  {
    // Ayuda y privacidad de la app del cliente: son las URL que piden App Store y Google Play.
    path: 'support',
    loadComponent: () => import('@landing/components/app-info/app-info-page.component').then(m => m.AppInfoPageComponent),
    data: { page: 'support' },
    title: `App support - ${PLATFORM_BRAND}`,
  },
  {
    path: 'app-privacy',
    loadComponent: () => import('@landing/components/app-info/app-info-page.component').then(m => m.AppInfoPageComponent),
    data: { page: 'privacy' },
    title: `App privacy - ${PLATFORM_BRAND}`,
  },
  // Las apps ya instaladas abren /faq
  { path: 'faq', redirectTo: 'support' },
  { path: 'contact', redirectTo: 'support' },
  {
    // PC-10 (D-77): proceso DMCA; sin agente cargado en la consola muestra "no disponible".
    path: 'dmca',
    loadComponent: () => import('@landing/components/dmca/dmca-page.component').then(m => m.DmcaPageComponent),
    title: `Copyright (DMCA) - ${PLATFORM_BRAND}`,
  },
  {
    // Siempre la última: sin ella una URL mal escrita dejaba la página en blanco.
    path: '**',
    loadComponent: () =>
      import('@landing/components/not-found/not-found.component').then(m => m.NotFoundComponent),
    title: `Page not found - ${PLATFORM_BRAND}`,
  },
];
