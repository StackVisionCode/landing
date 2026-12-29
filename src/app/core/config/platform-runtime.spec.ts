import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PLATFORM_FALLBACK,
  apiBaseFor,
  applyPlatformSettings,
  domainFromHost,
  loadPlatformRuntime,
  platformContact,
  platformDmcaAgent,
  platformRuntime,
  platformSalesEmail,
  platformSocialLinks,
  resetPlatformRuntimeForTests,
} from './platform-runtime';

/**
 * El landing no lleva el dominio ni la marca "horneados": salen del host y de PlatformSettings. Si esto
 * se rompe, un cambio de dominio o de nombre desde PlatformAdmin vuelve a exigir recompilar el landing.
 */
describe('platformRuntime', () => {
  afterEach(() => {
    resetPlatformRuntimeForTests();
    vi.unstubAllGlobals();
  });

  it('el dominio sale del host que sirve el landing (apex o www)', () => {
    expect(domainFromHost('www.newbrand.com')).toBe('newbrand.com');
    expect(domainFromHost('NewBrand.com.')).toBe('newbrand.com');
    expect(domainFromHost('taxoffix.io')).toBe('taxoffix.io');
  });

  it('sin un host público (localhost, IP, prerender) usa el respaldo', () => {
    expect(domainFromHost('localhost')).toBe(PLATFORM_FALLBACK.domain);
    expect(domainFromHost('127.0.0.1')).toBe(PLATFORM_FALLBACK.domain);
    expect(domainFromHost(null)).toBe(PLATFORM_FALLBACK.domain);
  });

  it('la API es api.{dominio}, salvo en localhost que va al gateway local', () => {
    expect(apiBaseFor('www.newbrand.com')).toBe('https://api.newbrand.com');
    expect(apiBaseFor('localhost')).toBe('http://localhost:5047');
  });

  it('aplica marca y razón social publicadas e ignora vacíos', () => {
    resetPlatformRuntimeForTests('www.newbrand.com');

    applyPlatformSettings({ brandName: 'NewBrand', legalName: ' ' });

    expect(platformRuntime()).toEqual({ domain: 'newbrand.com', brandName: 'NewBrand', legalName: 'TaxOffix LLC' });
  });

  it('guarda el contacto publicado para el pie de página', () => {
    applyPlatformSettings({
      contactEmail: 'info@taxoffix.io',
      phone: '+17282150020',
      phoneDisplay: '(728) 215-0020',
      fax: '+13053284365',
      faxDisplay: '(305) 328-4365',
      address: { street: '7901 4th St N, Suite 300', city: 'St. Petersburg', state: 'FL', postalCode: '33702' },
    });

    expect(platformContact()).toEqual({
      email: 'info@taxoffix.io',
      phone: '+17282150020',
      phoneDisplay: '(728) 215-0020',
      faxDisplay: '(305) 328-4365',
      street: '7901 4th St N, Suite 300',
      cityLine: 'St. Petersburg, FL 33702',
    });
  });

  it('sin contacto publicado, o con valores que no sirven, no hay nada que mostrar', () => {
    const nothing = { email: null, phone: null, phoneDisplay: null, faxDisplay: null, street: null, cityLine: null };
    expect(platformContact()).toEqual(nothing);

    applyPlatformSettings({
      contactEmail: 'no-at',
      phone: 'call us',
      phoneDisplay: '(728) 215-0020',
      fax: 'soon',
      faxDisplay: 'soon',
      address: null,
    });

    expect(platformContact()).toEqual(nothing);
  });

  it('las redes salen en orden fijo y la que está vacía no sale', () => {
    expect(platformSocialLinks()).toEqual([]);

    applyPlatformSettings({
      socialLinks: {
        x: '',
        youTube: 'https://www.youtube.com/@TaxOffix',
        linkedIn: null,
        instagram: 'https://www.instagram.com/taxoffixapp/',
        facebook: 'https://www.facebook.com/taxoffix',
      },
    });

    expect(platformSocialLinks()).toEqual([
      { network: 'facebook', url: 'https://www.facebook.com/taxoffix' },
      { network: 'instagram', url: 'https://www.instagram.com/taxoffixapp/' },
      { network: 'youTube', url: 'https://www.youtube.com/@TaxOffix' },
    ]);

    applyPlatformSettings({ socialLinks: { facebook: 'javascript:alert(1)', x: 'http://x.com/taxoffix' } });
    expect(platformSocialLinks()).toEqual([]);

    applyPlatformSettings({ socialLinks: null });
    expect(platformSocialLinks()).toEqual([]);
  });

  it('el correo de ventas sale de billingEmail; sin publicar no hay', () => {
    expect(platformSalesEmail()).toBeNull();

    applyPlatformSettings({ billingEmail: 'sales@taxoffix.io' });

    expect(platformSalesEmail()).toBe('sales@taxoffix.io');
  });

  it('lee /platform/settings/public de la API', async () => {
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ brandName: 'NewBrand', legalName: 'NewBrand Inc.' })),
    );
    vi.stubGlobal('fetch', fetchMock);

    await loadPlatformRuntime('https://api.newbrand.com/');

    expect(fetchMock).toHaveBeenCalledWith('https://api.newbrand.com/platform/settings/public', expect.anything());
    expect(platformRuntime().legalName).toBe('NewBrand Inc.');
  });

  it('si la API no contesta arranca con el respaldo', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))));

    await loadPlatformRuntime('https://api.taxoffix.io');

    expect(platformRuntime().brandName).toBe(PLATFORM_FALLBACK.brandName);
  });

  it('PC-10: el agente DMCA solo se publica con nombre, dirección y correo válidos', () => {
    applyPlatformSettings({
      dmcaAgent: { name: ' Jane Doe ', address: '100 Main St, Tampa, FL 33602', email: 'dmca@taxoffix.io', phone: '' },
    });
    expect(platformDmcaAgent()).toEqual({
      name: 'Jane Doe',
      address: '100 Main St, Tampa, FL 33602',
      email: 'dmca@taxoffix.io',
      phone: null,
    });

    applyPlatformSettings({ dmcaAgent: { name: 'Jane Doe', address: '', email: 'dmca@taxoffix.io' } });
    expect(platformDmcaAgent()).toBeNull();

    resetPlatformRuntimeForTests();
    expect(platformDmcaAgent()).toBeNull();
  });
});
