import { formatPhoneForDisplay, normalizePhoneToApi, savedPhoneToE164 } from './phone.util';

describe('phone.util', () => {
  it('normalizePhoneToApi deja + inicial y dígitos', () => {
    expect(normalizePhoneToApi(' +1 (809) 555-1234 ')).toBe('+18095551234');
    expect(normalizePhoneToApi('809+555')).toBe('809555');
    expect(normalizePhoneToApi(null)).toBe('');
  });

  it('formatPhoneForDisplay formatea US y deja el resto', () => {
    expect(formatPhoneForDisplay('+18095551234')).toBe('+1 (809) 555-1234');
    expect(formatPhoneForDisplay('+34600111222')).toBe('+34600111222');
    expect(formatPhoneForDisplay(undefined)).toBe('');
  });
});

describe('savedPhoneToE164 (lo guardado, para el input)', () => {
  it('respeta el código de país y quita los separadores', () => {
    expect(savedPhoneToE164('+18095551234')).toBe('+18095551234');
    expect(savedPhoneToE164('+1 (809) 555-1234')).toBe('+18095551234');
    expect(savedPhoneToE164('+525512345678')).toBe('+525512345678');
  });

  it('un valor viejo sin código es de +1; sin dígitos es vacío', () => {
    expect(savedPhoneToE164('809-555-1234')).toBe('+18095551234');
    expect(savedPhoneToE164('1-809-555-1234')).toBe('+18095551234');
    expect(savedPhoneToE164('+')).toBe('');
    expect(savedPhoneToE164(null)).toBe('');
  });
});
