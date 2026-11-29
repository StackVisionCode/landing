import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationStore } from '@core/i18n/translation.store';
import { PLATFORM_BRAND } from '@core/config/site-config';

/**
 * Marco común del alta (/register, /register/payment-received, /register/complete):
 * panel azul redondeado con los 4 pasos a la izquierda en escritorio, cabecera compacta con
 * barra de avance en móvil, y el formulario sobre blanco. `step` es el paso actual (1–4).
 */
@Component({
  selector: 'app-register-shell',
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="flex min-h-screen flex-col bg-white font-sans text-twilight lg:flex-row lg:p-4">
      <aside
        class="relative hidden w-[520px] shrink-0 flex-col justify-between overflow-hidden rounded-3xl bg-[linear-gradient(160deg,#12304A_0%,#0A3F8F_60%,#057BC1_100%)] p-11 text-white lg:flex xl:w-[540px]"
      >
        <!-- Anillos decorativos en la esquina inferior derecha. -->
        <span class="pointer-events-none absolute -bottom-52 -right-40 h-[560px] w-[560px] rounded-full border border-white/10" aria-hidden="true"></span>
        <span class="pointer-events-none absolute -bottom-36 -right-24 h-[420px] w-[420px] rounded-full border border-white/10" aria-hidden="true"></span>

        <a routerLink="/" [attr.aria-label]="brand" class="relative flex items-center gap-2">
          <img src="img/logo-mark.png" alt="" class="h-7 w-auto brightness-0 invert" />
          <span class="ml-0.5 font-display text-[22px] font-extrabold tracking-tight">Taxoffix</span>
        </a>

        <div class="relative space-y-9">
          <h1 class="font-display text-[38px] font-semibold leading-[1.12] tracking-[-0.03em]">{{ t().regShellHeadline }}</h1>
          <ol class="space-y-5">
            @for (label of labels(); track $index) {
              <li class="flex items-center gap-3.5">
                @if ($index + 1 < step()) {
                  <span class="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-star text-white ring-1 ring-white/30">
                    <ion-icon name="checkmark" class="text-base"></ion-icon>
                  </span>
                  <span class="text-[17px] font-medium text-white">{{ label }}</span>
                } @else if ($index + 1 === step()) {
                  <span class="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-white font-display text-[15px] font-bold text-twilight">{{ $index + 1 }}</span>
                  <span class="text-[17px] font-semibold text-white">{{ label }}</span>
                } @else {
                  <span class="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-white/35 font-display text-[15px] font-bold text-white/60">{{ $index + 1 }}</span>
                  <span class="text-[17px] font-medium text-white/60">{{ label }}</span>
                }
              </li>
            }
          </ol>
        </div>

        <p class="relative max-w-[380px] text-[13px] leading-normal text-white/70">{{ footnote() || t().regPanelFootnote }}</p>
      </aside>

      <header class="bg-[linear-gradient(120deg,#12304A_0%,#0A3F8F_70%,#057BC1_100%)] px-6 pb-5 pt-8 text-white lg:hidden">
        <div class="flex items-center justify-between">
          <a routerLink="/" [attr.aria-label]="brand" class="flex items-center gap-2">
            <img src="img/logo-mark.png" alt="" class="h-6 w-auto brightness-0 invert" />
            <span class="font-display text-xl font-extrabold tracking-tight">Taxoffix</span>
          </a>
          <span class="text-xs font-semibold text-lime">{{ counter() }}</span>
        </div>
        <div class="mt-4 flex gap-1.5" aria-hidden="true">
          @for (n of [1, 2, 3, 4]; track n) {
            <span class="h-1 flex-1 rounded-full" [class.bg-white]="n <= step()" [class.bg-white/25]="n > step()"></span>
          }
        </div>
        <p class="mt-3 text-[13px] text-white/80">{{ labels()[step() - 1] }}</p>
      </header>

      <main class="flex flex-1 items-center justify-center px-6 py-10 lg:p-14">
        <div class="w-full max-w-[440px]">
          <ng-content />
        </div>
      </main>
    </div>
  `,
})
export class RegisterShellComponent {
  /** Marca de la plataforma (site-config): nombre accesible del logotipo. */
  protected readonly brand = PLATFORM_BRAND;
  protected readonly t = inject(TranslationStore).t;

  readonly step = input.required<number>();
  readonly footnote = input('');

  protected readonly labels = computed(() => [
    this.t().regStepVerify,
    this.t().regStepDetails,
    this.t().regStepPayment,
    this.t().regStepOffice,
  ]);
  protected readonly counter = computed(() => this.t().regStepCounter.replace('{n}', String(this.step())));
}
