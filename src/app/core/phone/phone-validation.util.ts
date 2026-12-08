import utils from 'intl-tel-input/utils';
import { normalizePhoneToApi } from './phone.util';

// Lo que acepta el backend; con +1 el número nacional tiene exactamente 10 dígitos.
const E164_REGEX = /^\+(1\d{10}|[2-9]\d{6,14})$/;

/**
 * Teléfono en E.164 con un largo posible en su país. Vacío es válido (el teléfono es opcional); sin '+' no,
 * porque no se adivina el país.
 */
export function isValidPhone(raw: string | null | undefined): boolean {
  if (String(raw ?? '').trim() === '') return true;
  const e164 = normalizePhoneToApi(raw);
  return E164_REGEX.test(e164) && utils.isValidNumber(e164, undefined);
}
