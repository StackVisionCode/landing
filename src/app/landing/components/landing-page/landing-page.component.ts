import { Component } from '@angular/core';
import { NavbarComponent } from '@landing/ui/navbar/navbar.component';
import { HeroComponent } from '@landing/ui/hero/hero.component';
import { ProductVideoComponent } from '@landing/ui/product-video/product-video.component';
import { BenefitsComponent } from '@landing/ui/benefits/benefits.component';
import { HowItWorksComponent } from '@landing/ui/how-it-works/how-it-works.component';
import { TeamPhotoComponent } from '@landing/ui/team-photo/team-photo.component';
import { AppBannerComponent } from '@landing/ui/app-banner/app-banner.component';
import { PricingComponent } from '@landing/ui/pricing/pricing.component';
import { PlanComparisonComponent } from '@landing/ui/plan-comparison/plan-comparison.component';
import { AddOnsComponent } from '@landing/ui/addons/addons.component';
import { FaqComponent } from '@landing/ui/faq/faq.component';
import { CtaComponent } from '@landing/ui/cta/cta.component';

/**
 * Landing V4: hero con video de fondo, video de producto, beneficios en carrusel, dos bloques con
 * foto, pasos, banner de la app de clientes, precios, FAQ y cierre. La grilla de funciones con demos
 * y el newsletter de la versión anterior siguen en el repo, pero ya no forman parte de la página.
 */
@Component({
  selector: 'app-landing-page',
  imports: [
    NavbarComponent,
    HeroComponent,
    ProductVideoComponent,
    BenefitsComponent,
    HowItWorksComponent,
    TeamPhotoComponent,
    AppBannerComponent,
    PricingComponent,
    PlanComparisonComponent,
    AddOnsComponent,
    FaqComponent,
    CtaComponent,
  ],
  templateUrl: './landing-page.component.html',
})
export class LandingPageComponent {}
