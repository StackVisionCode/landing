import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyPlatformSettings, resetPlatformRuntimeForTests } from '@core/config/platform-runtime';
import { SITE_CONFIG, officeWorkspaceUrl } from '@core/config/site-config';
import { AppInfoPageComponent, officeSlug } from './app-info-page.component';

describe('AppInfoPageComponent', () => {
  const assign = vi.fn();

  function render(page: string) {
    TestBed.configureTestingModule({
      imports: [AppInfoPageComponent],
      providers: [provideRouter([]), { provide: ActivatedRoute, useValue: { snapshot: { data: { page } } } }],
    });
    const fixture = TestBed.createComponent(AppInfoPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const continueWith = (typed: string) => {
      const input = el.querySelector<HTMLInputElement>('#office-address')!;
      input.value = typed;
      input.dispatchEvent(new Event('input'));
      el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();
    };
    return { el, continueWith, component: fixture.componentInstance };
  }

  beforeEach(() => assign.mockReset());

  it('the contact box shows the published fax, and nothing when there is none', () => {
    applyPlatformSettings({ fax: '+13053284365', faxDisplay: '(305) 328-4365' });
    expect(render('support').el.querySelector('[data-testid="app-info-fax"]')?.textContent).toContain('(305) 328-4365');

    resetPlatformRuntimeForTests();
    TestBed.resetTestingModule();
    expect(render('support').el.querySelector('[data-testid="app-info-fax"]')).toBeNull();
  });

  it('reads the office from a name, a host or a full address', () => {
    const suffix = '.taxoffix.io';
    expect(officeSlug(' Rivera ', suffix)).toBe('rivera');
    expect(officeSlug('rivera.taxoffix.io', suffix)).toBe('rivera');
    expect(officeSlug('https://rivera.taxoffix.io/portal/login?x=1', suffix)).toBe('rivera');
    expect(officeSlug('', suffix)).toBeNull();
    expect(officeSlug('rivera.example.com', suffix)).toBeNull();
    expect(officeSlug('javascript:alert(1)//', suffix)).toBe('javascript');
  });

  it('takes the client to the page of that office', () => {
    const { component, continueWith } = render('data');
    (component as unknown as { document: unknown }).document = { location: { assign } };

    continueWith('Rivera');

    expect(assign).toHaveBeenCalledWith(officeWorkspaceUrl('rivera', '/portal/client/auth/your-data'));
  });

  it('asks for a valid address before leaving', () => {
    const { el, continueWith } = render('data');

    continueWith('not an office');

    expect(el.querySelector('[role="alert"]')?.textContent).toContain(SITE_CONFIG.subdomainSuffix);
  });

  it('links the help and the app privacy to that page', () => {
    expect(render('support').el.querySelector('main a[href="/your-data"]')).not.toBeNull();
    TestBed.resetTestingModule();
    expect(render('privacy').el.querySelector('main a[href="/your-data"]')).not.toBeNull();
  });
});
