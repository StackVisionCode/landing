import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewEncapsulation,
  effect,
  forwardRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import intlTelInput, { type Iso2, type Iti } from 'intl-tel-input';
import { es } from 'intl-tel-input/locale';
import utils from 'intl-tel-input/utils';
import type { Lang } from '@core/i18n/translation.model';
import { TranslationStore } from '@core/i18n/translation.store';
import { normalizePhoneToApi, savedPhoneToE164 } from '@core/phone/phone.util';

// Incluido en el mismo bundle: si cargara aparte, guardar rápido perdería el número.
intlTelInput.utils = utils;

/** País por defecto y los que salen primero en la lista. */
const DEFAULT_COUNTRY: Iso2 = 'us';
const FIRST_COUNTRIES: Iso2[] = ['us', 'do', 'pr', 'mx'];

let nextId = 0;

/**
 * Copia del componente del CRM. Input de teléfono único de la app: selector de país con buscador (EE. UU. por defecto), formato del país
 * mientras se escribe; al teclear o pegar no pasa de los dígitos que ese país admite. Entrega siempre E.164
 * (`+18095551234`), o vacío.
 *
 * Uso: `<app-phone-input [value]="x()" (valueChange)="x.set($event)" />`, o con `ngModel`/`formControl`.
 * `inputClass` recibe las clases del input del formulario donde se usa.
 */
@Component({
  selector: 'app-phone-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // La lista de países se monta en el <body>: los estilos no pueden ir encapsulados.
  encapsulation: ViewEncapsulation.None,
  styleUrl: './phone-input.component.css',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PhoneInputComponent), multi: true },
  ],
  host: { class: 'relative block' },
  template: `
    <input
      #field
      type="tel"
      inputmode="tel"
      autocomplete="tel"
      [attr.id]="inputId ?? autoId"
      [attr.name]="name"
      [attr.aria-label]="ariaLabel"
      [attr.aria-invalid]="invalid ? true : null"
      [attr.aria-describedby]="describedBy"
      [class]="inputClass"
      [required]="required"
      (blur)="onTouched()"
    />
  `,
})
export class PhoneInputComponent
  implements OnChanges, AfterViewInit, OnDestroy, ControlValueAccessor
{
  /** E.164 guardado (o un formato viejo, que se lee como +1). */
  @Input() value: string | null | undefined = null;
  @Input() disabled = false;
  @Input() readonly = false;
  @Input() required = false;
  @Input() invalid = false;
  @Input() inputClass = '';
  @Input() inputId: string | null = null;
  @Input() name: string | null = null;
  @Input() ariaLabel: string | null = null;
  @Input() describedBy: string | null = null;
  @Output() readonly valueChange = new EventEmitter<string>();

  private readonly lang = inject(TranslationStore).lang;
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  protected readonly autoId = `phone-input-${nextId++}`;
  private readonly viewReady = signal(false);
  private widget: Iti | null = null;
  private builtLang: Lang | null = null;
  private e164 = '';
  private formDisabled = false;
  private onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  constructor() {
    // Los nombres de los países se fijan al crear el selector: al cambiar de idioma se vuelve a crear.
    effect(() => {
      const lang = this.lang();
      if (this.viewReady() && lang !== this.builtLang) untracked(() => this.build());
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value']) this.show(this.value);
    if (changes['disabled'] || changes['readonly']) this.applyState();
  }

  ngAfterViewInit(): void {
    // Dentro de un <label> sin `for`, pulsar su texto abriría la lista de países en vez de ir al número.
    const label = this.field().nativeElement.closest('label');
    if (label && !label.htmlFor) label.htmlFor = this.field().nativeElement.id;
    this.build();
    this.viewReady.set(true);
  }

  ngOnDestroy(): void {
    this.field().nativeElement.removeEventListener('input', this.onInput);
    this.widget?.destroy();
    this.widget = null;
  }

  writeValue(value: string | null | undefined): void {
    this.show(value);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled = isDisabled;
    this.applyState();
  }

  private build(): void {
    const field = this.field().nativeElement;
    const lang = this.lang();
    field.removeEventListener('input', this.onInput);
    this.widget?.destroy();
    field.value = this.e164;
    this.widget = intlTelInput(field, {
      initialCountry: DEFAULT_COUNTRY,
      countryOrder: FIRST_COUNTRIES,
      countryNameLocale: lang,
      uiTranslations: lang === 'es' ? es : {},
      containerClass: 'phone-input',
      // Fuera del formulario: dentro, un panel con scroll recortaría la lista.
      dropdownParent: document.body,
      matchDropdownWidth: false,
    });
    this.builtLang = lang;
    this.applyState();
    // Después de crear el selector: así se lee el número que él ya procesó.
    field.addEventListener('input', this.onInput);
  }

  private readonly onInput = (): void => {
    // Un número incompleto sale del selector con guiones.
    const next = normalizePhoneToApi(this.widget?.getNumber());
    if (next === this.e164) return;
    this.e164 = next;
    this.onChange(next);
    this.valueChange.emit(next);
  };

  /** El padre devuelve lo que acabamos de emitir: se conserva lo que se ve. Un valor nuevo no se emite. */
  private show(value: string | null | undefined): void {
    const next = savedPhoneToE164(value);
    if (next === this.e164) return;
    this.e164 = next;
    if (!this.widget) return;
    if (next === '') this.widget.setSelectedCountry(DEFAULT_COUNTRY);
    this.widget.setNumber(next);
  }

  private applyState(): void {
    const disabled = this.disabled || this.formDisabled;
    this.widget?.setDisabled(disabled);
    this.widget?.setReadonly(this.readonly);
    // setReadonly(false) vuelve a activar el botón del país.
    if (disabled) this.widget?.setDisabled(true);
  }
}
