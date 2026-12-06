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
    expect(contact.querySelector('address')?.textContent?.trim()).toBe(
      '7901 4th St N, Suite 300, St. Petersburg, FL 33702',
    );
  });

  it('sin contacto publicado no pinta líneas vacías', () => {
    expect(render().querySelector('[data-testid="footer-contact"]')).toBeNull();
  });
});
