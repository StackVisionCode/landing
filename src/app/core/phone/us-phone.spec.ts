import { isUsPhone, readUsPhone, usPhoneDisplay } from './us-phone';

describe('us-phone', () => {
  it('deja solo dígitos, con formato y como mucho 10', () => {
    expect(readUsPhone('abc305x555 0199 999')).toEqual({ display: '(305) 555-0199', e164: '+13055550199' });
    expect(readUsPhone('305')).toEqual({ display: '305', e164: '+1305' });
    expect(readUsPhone('3055')).toEqual({ display: '(305) 5', e164: '+13055' });
    expect(readUsPhone('letters only')).toEqual({ display: '', e164: '' });
  });

  it('quita el 1 del país si llega pegado con él', () => {
    expect(readUsPhone('+1 (305) 555-0199').e164).toBe('+13055550199');
    expect(readUsPhone('1-305-555-0199').e164).toBe('+13055550199');
  });

  it('muestra un valor guardado y valida que tenga los 10 dígitos', () => {
    expect(usPhoneDisplay('+13055550199')).toBe('(305) 555-0199');
    expect(usPhoneDisplay('')).toBe('');
    // El +1 guardado no vuelve como dígito del número: escribir "1" deja "1", no "11".
    expect(usPhoneDisplay('+11')).toBe('1');
    expect(usPhoneDisplay('+1305')).toBe('305');
    expect(usPhoneDisplay(readUsPhone('1').e164)).toBe('1');
    expect(isUsPhone('+13055550199')).toBe(true);
    expect(isUsPhone('+1305555')).toBe(false);
    expect(isUsPhone('+523055550199')).toBe(false);
  });
});
