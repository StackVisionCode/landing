import { isValidPhone } from './phone-validation.util';

describe('isValidPhone', () => {
  it('con +1 exige exactamente 10 dígitos', () => {
    expect(isValidPhone('+1809555')).toBe(false);
    expect(isValidPhone('+180955512')).toBe(false);
    expect(isValidPhone('+180955512345')).toBe(false);
    expect(isValidPhone('+18095551234')).toBe(true);
    expect(isValidPhone('+1 809 555 1234')).toBe(true);
  });

  it('cada país con su largo: completo vale, incompleto o con dígitos de más no', () => {
    for (const phone of ['+525512345678', '+34600111222', '+573001234567', '+50370123456', '+447400123456']) {
      expect(isValidPhone(phone), phone).toBe(true);
    }
    for (const phone of ['+52551234567', '+3460011122', '+346001112223', '+50370123']) {
      expect(isValidPhone(phone), phone).toBe(false);
    }
  });

  it('vacío es válido; sin + o con un código que no existe, no', () => {
    expect(isValidPhone('')).toBe(true);
    expect(isValidPhone(null)).toBe(true);
    expect(isValidPhone('8095551234')).toBe(false);
    expect(isValidPhone('+0123456789')).toBe(false);
    expect(isValidPhone('+9991234567')).toBe(false);
  });
});
