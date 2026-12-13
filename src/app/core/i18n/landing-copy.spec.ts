import { LANDING_COPY } from './landing-copy';

// D-89 (PW-25): un add-on cancelado sigue activo hasta el fin del período pagado, sin reembolso parcial.
describe('LANDING_COPY add-ons', () => {
  it('dice que se cancela cuando quiera y sigue hasta el fin de lo pagado, sin reembolso parcial', () => {
    expect(LANDING_COPY.en.addons.subtitle).toContain('stay active until the end of the period you already paid for');
    expect(LANDING_COPY.en.addons.subtitle).toContain('no partial refund');
    expect(LANDING_COPY.es.addons.subtitle).toContain('siguen activos hasta el final del período que ya pagaste');
    expect(LANDING_COPY.es.addons.subtitle).toContain('sin reembolso parcial');
  });
});
