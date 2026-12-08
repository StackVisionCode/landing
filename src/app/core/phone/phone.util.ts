/**
 * Teléfonos: normalización al formato del backend y presentación.
 *
 * Movido tal cual desde `features/clients/utils/customer-form-normalizers.ts`. Replica el Value Object `PhoneNumber.cs` de Customer:
 * lo guardado es E.164. La validación está en `phone-validation.util.ts`, aparte porque pesa (reglas por país).
 */

/** Deja solo '+' inicial y dígitos (igual que el VO). NO valida. */
export function normalizePhoneToApi(raw: string | null | undefined): string {
  const cleaned = String(raw ?? '').replace(/[^\d+]/g, '');
  // Solo un '+' y solo al inicio.
  const plus = cleaned.startsWith('+') ? '+' : '';
  return plus + cleaned.replace(/\+/g, '');
}

/** Formato de presentación. US (+1, 11 dígitos) → "+1 (809) 555-1234"; otros E.164 se muestran tal cual. */
export function formatPhoneForDisplay(e164: string | null | undefined): string {
  const value = String(e164 ?? '');
  if (value === '') return '';
  const digits = value.replace(/\D/g, '');
  if (value.startsWith('+1') && digits.length === 11) {
    const n = digits.slice(1);
    return `+1 (${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}`;
  }
  return value;
}

/**
 * Un teléfono guardado en E.164. Un formato viejo sin código (`809-555-1234`, `(555) 123-4567`, `1-809-…`)
 * es de +1, igual que en el backend. Vacío si no hay dígitos.
 */
export function savedPhoneToE164(value: string | null | undefined): string {
  const phone = normalizePhoneToApi(value);
  if (phone === '' || phone === '+') return '';
  if (phone.startsWith('+')) return phone;
  return phone.length === 11 && phone.startsWith('1') ? `+${phone}` : `+1${phone}`;
}
