import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TranslationStore } from '@core/i18n/translation.store';
import { PhoneInputComponent } from './phone-input.component';

/** Uso con signals: lo que emite vuelve a entrar como `value`. */
@Component({
  imports: [PhoneInputComponent],
  template: `<app-phone-input
    [value]="phone()"
    (valueChange)="phone.set($event)"
    ariaLabel="Phone"
  />`,
})
class SignalHostComponent {
  readonly phone = signal<string | null>(null);
}

@Component({
  imports: [PhoneInputComponent, FormsModule],
  template: `<app-phone-input [(ngModel)]="phone" name="phone" />`,
})
class NgModelHostComponent {
  phone: string | null = '+18095551234';
}

@Component({
  imports: [PhoneInputComponent, ReactiveFormsModule],
  template: `<app-phone-input [formControl]="control" />`,
})
class ReactiveHostComponent {
  readonly control = new FormControl<string | null>('+525512345678');
}

@Component({
  imports: [PhoneInputComponent],
  template: `<label>Phone <app-phone-input /></label>`,
})
class LabelHostComponent {}

function input(fixture: ComponentFixture<unknown>): HTMLInputElement {
  return (fixture.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
}

/** Código del país elegido, el que se ve delante del número. */
function dialCode(fixture: ComponentFixture<unknown>): string | null {
  return (
    (fixture.nativeElement as HTMLElement)
      .querySelector('.iti__selected-dial-code')
      ?.textContent?.trim() ?? null
  );
}

function countryButton(fixture: ComponentFixture<unknown>): HTMLButtonElement {
  return (fixture.nativeElement as HTMLElement).querySelector(
    'button.iti__selected-country',
  ) as HTMLButtonElement;
}

/** Abre la lista (montada en el <body>) y elige el país. */
function pickCountry(fixture: ComponentFixture<unknown>, iso2: string): void {
  countryButton(fixture).click();
  document.body.querySelector<HTMLElement>(`.iti__country[data-iso2="${iso2}"]`)?.click();
  fixture.detectChanges();
}

function type(fixture: ComponentFixture<unknown>, value: string): void {
  const element = input(fixture);
  element.value = value;
  element.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

async function create<T>(host: new () => T): Promise<ComponentFixture<T>> {
  const fixture = TestBed.createComponent(host);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

describe('PhoneInputComponent', () => {
  beforeEach(() => TestBed.inject(TranslationStore).setLang('en'));
  afterEach(() => {
    TestBed.inject(TranslationStore).setLang('en');
    TestBed.resetTestingModule();
  });

  it('empieza en EE. UU. con un input de teléfono para el navegador y el teclado del móvil', async () => {
    const fixture = await create(SignalHostComponent);

    expect(dialCode(fixture)).toBe('+1');
    expect(countryButton(fixture).getAttribute('aria-label')).toContain('United States');
    expect(input(fixture).type).toBe('tel');
    expect(input(fixture).getAttribute('inputmode')).toBe('tel');
    expect(input(fixture).getAttribute('autocomplete')).toBe('tel');
    expect(input(fixture).getAttribute('aria-label')).toBe('Phone');
  });

  it('entrega E.164 al momento y reconoce el país de un +1', async () => {
    const fixture = await create(SignalHostComponent);

    type(fixture, '8095551234');

    expect(fixture.componentInstance.phone()).toBe('+18095551234');
    expect(dialCode(fixture)).toBe('+1');
    expect(countryButton(fixture).getAttribute('aria-label')).toContain('Dominican Republic');
  });

  it('con otro país elegido, los mismos 10 dígitos llevan su código', async () => {
    const fixture = await create(SignalHostComponent);

    pickCountry(fixture, 'mx');
    type(fixture, '5512345678');

    expect(dialCode(fixture)).toBe('+52');
    expect(fixture.componentInstance.phone()).toBe('+525512345678');
  });

  it('cambiar el país con el número ya escrito lo vuelve a entregar', async () => {
    const fixture = await create(SignalHostComponent);

    type(fixture, '5512345678');
    expect(fixture.componentInstance.phone()).toBe('+15512345678');
    pickCountry(fixture, 'mx');

    expect(fixture.componentInstance.phone()).toBe('+525512345678');
  });

  it('el 0 nacional de otros países no se guarda', async () => {
    const fixture = await create(SignalHostComponent);

    pickCountry(fixture, 'gb');
    type(fixture, '07400123456');

    expect(fixture.componentInstance.phone()).toBe('+447400123456');
  });

  it('pegar un número con código elige el país', async () => {
    const fixture = await create(SignalHostComponent);

    type(fixture, '+34 600 111 222');

    expect(dialCode(fixture)).toBe('+34');
    expect(fixture.componentInstance.phone()).toBe('+34600111222');
    expect(input(fixture).value).not.toContain('+34');
  });

  it('un valor nuevo del padre se muestra sin volver a emitirse, y vaciarlo vuelve a EE. UU.', async () => {
    const fixture = await create(SignalHostComponent);

    fixture.componentInstance.phone.set('+34600111222');
    fixture.detectChanges();
    expect(dialCode(fixture)).toBe('+34');

    fixture.componentInstance.phone.set('');
    fixture.detectChanges();
    expect(input(fixture).value).toBe('');
    expect(dialCode(fixture)).toBe('+1');
    expect(fixture.componentInstance.phone()).toBe('');
  });

  it('borrar el número entrega vacío', async () => {
    const fixture = await create(SignalHostComponent);

    type(fixture, '8095551234');
    type(fixture, '');

    expect(fixture.componentInstance.phone()).toBe('');
  });

  it('con ngModel muestra lo guardado y devuelve E.164 al escribir, aunque esté incompleto', async () => {
    const fixture = await create(NgModelHostComponent);

    expect(input(fixture).value.replace(/\D/g, '')).toBe('8095551234');
    type(fixture, '305555012');
    expect(fixture.componentInstance.phone).toBe('+1305555012');
  });

  it('con formularios reactivos respeta un número de otro país, no lo ensucia y se deshabilita', async () => {
    const fixture = await create(ReactiveHostComponent);
    const { control } = fixture.componentInstance;

    expect(dialCode(fixture)).toBe('+52');
    expect(control.value).toBe('+525512345678');
    expect(control.dirty).toBe(false);

    control.disable();
    fixture.detectChanges();
    expect(input(fixture).disabled).toBe(true);
    expect(countryButton(fixture).disabled).toBe(true);
  });

  it('un valor viejo sin código (809-555-1234) se muestra como +1', async () => {
    const fixture = await create(SignalHostComponent);
    fixture.componentInstance.phone.set('809-555-1234');
    fixture.detectChanges();

    expect(input(fixture).value.replace(/\D/g, '')).toBe('8095551234');
    expect(dialCode(fixture)).toBe('+1');
  });

  it('en español los países salen en español, y al cambiar de idioma se conserva el número', async () => {
    const fixture = await create(SignalHostComponent);
    type(fixture, '+525512345678');

    TestBed.inject(TranslationStore).setLang('es');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(countryButton(fixture).getAttribute('aria-label')).toContain('México');
    expect(fixture.componentInstance.phone()).toBe('+525512345678');
    type(fixture, '5587654321');
    expect(fixture.componentInstance.phone()).toBe('+525587654321');
  });

  it('dentro de un label, su texto lleva al número y no a la lista de países', async () => {
    const fixture = await create(LabelHostComponent);
    const label = (fixture.nativeElement as HTMLElement).querySelector('label') as HTMLLabelElement;

    expect(label.control).toBe(input(fixture));
  });

  it('al destruirse no deja la lista en el body', async () => {
    const fixture = await create(SignalHostComponent);
    countryButton(fixture).click();
    expect(document.body.querySelector('.iti--detached-country-selector')).not.toBeNull();

    fixture.destroy();

    expect(document.body.querySelector('.iti--detached-country-selector')).toBeNull();
  });
});
