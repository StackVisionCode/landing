import { legalDay, officeAgreements } from './legal.model';
import { legalDocument } from './legal.testing';

describe('Centro legal: modelo', () => {
  it('la oficina acepta los Términos y lo que forma parte de ellos, no lo de otros', () => {
    const documents = [
      legalDocument('terms'),
      legalDocument('billing', { acceptance: 'IncludedInOffice' }),
      legalDocument('future', { acceptance: 'IncludedInOffice', current: null }),
      legalDocument('staff-terms', { acceptance: 'Person' }),
      legalDocument('privacy', { acceptance: 'NoticeOnly' }),
    ];

    expect(officeAgreements(documents).map(({ slug, termsVersionId }) => [slug, termsVersionId])).toEqual([
      ['terms', 'terms-1'],
      ['billing', 'billing-1'],
    ]);
  });

  it('cuenta el día de vigencia en la zona de la empresa', () => {
    // Medianoche del 1 de febrero en Miami.
    expect(legalDay('2027-02-01T05:00:00Z', 'en')).toBe('February 1, 2027');
    expect(legalDay('2027-02-01T04:59:00Z', 'es')).toBe('31 de enero de 2027');
  });
});
