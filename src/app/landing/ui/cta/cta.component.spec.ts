import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { applyPlatformSettings, resetPlatformRuntimeForTests } from '@core/config/platform-runtime';
import { CtaComponent } from './cta.component';

describe('CtaComponent', () => {
  afterEach(() => {
    resetPlatformRuntimeForTests();
    TestBed.resetTestingModule();
  });

  function render(): HTMLElement {
    TestBed.configureTestingModule({ imports: [CtaComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(CtaComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('el pie muestra el correo, el teléfono y la dirección publicados', () => {
    applyPlatformSettings({
      contactEmail: 'info@taxoffix.io',
      phone: '+17282150020',
      phoneDisplay: '(728) 215-0020',
      address: { street: '7901 4th St N, Suite 300', city: 'St. Petersburg', state: 'FL', postalCode: '33702' },
    });

    const contact = render().querySelector('[data-testid="footer-contact"]') as HTMLElement;

    expect(contact.querySelector('a[href="mailto:info@taxoffix.io"]')?.textContent?.trim()).toBe('info@taxoffix.io');
    expect(contact.querySelector('a[href="tel:+17282150020"]')?.textContent?.trim()).toBe('(728) 215-0020');
    expect(contact.querySelector('address')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      '7901 4th St N, Suite 300, St. Petersburg, FL 33702',
    );
  });

  it('el fax sale con su icono y la palabra Fax, sin enlace', () => {
    applyPlatformSettings({ fax: '+13053284365', faxDisplay: '(305) 328-4365' });

    const fax = render().querySelector('[data-testid="footer-fax"]') as HTMLElement;

    expect(fax.textContent?.replace(/\s+/g, ' ').trim()).toBe('Fax (305) 328-4365');
    expect(fax.querySelector('ion-icon')?.getAttribute('name')).toBe('print-outline');
    expect(fax.querySelector('a')).toBeNull();
  });

  it('cada red con enlace sale con su icono y su nombre; las vacías no salen', () => {
    applyPlatformSettings({
      socialLinks: {
        facebook: 'https://www.facebook.com/taxoffix',
        instagram: 'https://www.instagram.com/taxoffixapp/',
        youTube: 'https://www.youtube.com/@TaxOffix',
        linkedIn: null,
        x: '',
      },
    });

    const links = [...render().querySelectorAll<HTMLAnchorElement>('[data-testid="footer-social"] a')];

    expect(links.map((a) => [a.getAttribute('aria-label'), a.href, a.querySelector('ion-icon')?.getAttribute('name')])).toEqual([
      ['Facebook', 'https://www.facebook.com/taxoffix', 'logo-facebook'],
      ['Instagram', 'https://www.instagram.com/taxoffixapp/', 'logo-instagram'],
      ['YouTube', 'https://www.youtube.com/@TaxOffix', 'logo-youtube'],
    ]);
    expect(links.every((a) => a.target === '_blank' && a.rel.includes('noopener'))).toBe(true);
  });

  it('LinkedIn y X aparecen solos el día que tengan enlace', () => {
    applyPlatformSettings({
      socialLinks: { linkedIn: 'https://www.linkedin.com/company/taxoffix', x: 'https://x.com/taxoffix' },
    });

    const icons = [...render().querySelectorAll('[data-testid="footer-social"] ion-icon')];

    expect(icons.map((icon) => icon.getAttribute('name'))).toEqual(['logo-linkedin', 'logo-x']);
  });

  it('sin contacto ni redes publicadas no pinta líneas vacías', () => {
    const footer = render();

    expect(footer.querySelector('[data-testid="footer-contact"]')).toBeNull();
    expect(footer.querySelector('[data-testid="footer-social"]')).toBeNull();
  });
});
