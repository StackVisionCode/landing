/**
 * Teléfono de EE. UU. con +1 fijo: solo dígitos, como mucho 10, con formato `(305) 555-0199`. A la API va
 * en E.164 (`+13055550199`). Mismo criterio que `phone.util` del CRM, sin el modo internacional.
 */

/** Dígitos del número sin el +1. */
export const US_PHONE_DIGITS = 10;
/** Largo de `(305) 555-0199`: tope del input. */
export const US_PHONE_MAX_LENGTH = 14;

export interface UsPhoneEntry {
  /** Lo que muestra el input, sin el +1 (va fijo delante). */
  readonly display: string;
  /** E.164 para la API, o vacío. Puede estar incompleto: la validación lo decide. */
  readonly e164: string;
}

/** Lee lo escrito o pegado. Si llegan 11 dígitos con el 1 del país (`+1 305…`, `1-305-…`), se quita el 1. */
export function readUsPhone(typed: string): UsPhoneEntry {
  let digits = typed.replace(/\D/g, '');
  if (digits.length > US_PHONE_DIGITS && digits.startsWith('1')) {
    digits = digits.slice(1);
  }
  const national = digits.slice(0, US_PHONE_DIGITS);
  return { display: formatNational(national), e164: national ? `+1${national}` : '' };
}

/** Un E.164 guardado, listo para el input. El +1 es el país, no un dígito del número. */
export function usPhoneDisplay(e164: string | null | undefined): string {
  const value = String(e164 ?? '').trim();
  if (!value.startsWith('+1')) {
    return readUsPhone(value).display;
  }
  return formatNational(value.slice(2).replace(/\D/g, '').slice(0, US_PHONE_DIGITS));
}

/** Completo: +1 y exactamente 10 dígitos. */
export function isUsPhone(e164: string | null | undefined): boolean {
  return /^\+1\d{10}$/.test(String(e164 ?? ''));
}

/** Formato progresivo: `305`, `(305) 555`, `(305) 555-0199`. Nunca termina en un separador. */
function formatNational(digits: string): string {
  if (digits.length <= 3) {
    return digits;
  }
  if (digits.length <= 6) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  }
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}
