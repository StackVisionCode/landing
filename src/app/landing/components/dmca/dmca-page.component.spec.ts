import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { applyPlatformSettings, resetPlatformRuntimeForTests } from '@core/config/platform-runtime';
import { TranslationStore } from '@core/i18n/translation.store';
import { DmcaPageComponent } from './dmca-page.component';

// PC-10 (D-77): la página DMCA solo se publica con el agente cargado en la consola.
describe('DmcaPageComponent', () => {
  function render() {
    TestBed.configureTestingModule({
      imports: [DmcaPageComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DmcaPageComponent);
    fixture.detectChanges();
    return { page: fixture.nativeElement as HTMLElement, c: TestBed.inject(TranslationStore).c };
  }

  afterEach(() => {
    TestBed.resetTestingModule();
    resetPlatformRuntimeForTests();
  });

  it('sin agente no publica el proceso ni datos inventados', () => {
    const { page, c } = render();

    expect(page.querySelector('h1')?.textContent).toContain(c().dmcaPage.unavailableTitle);
    expect(page.querySelector('[data-testid="dmca-agent"]')).toBeNull();
  });

  it('con agente muestra sus datos, el aviso, la contranotificación y la política de reincidentes', () => {
    applyPlatformSettings({
      dmcaAgent: {
        name: 'Jane Doe',
        address: '100 Main St, Tampa, FL 33602',
        email: 'dmca@taxoffix.io',
      },
    });
    const { page, c } = render();

    const agent = page.querySelector('[data-testid="dmca-agent"]');
    expect(agent?.textContent).toContain('Jane Doe');
    expect(agent?.textContent).toContain('100 Main St, Tampa, FL 33602');
    expect(agent?.querySelector('a[href="mailto:dmca@taxoffix.io"]')).not.toBeNull();
    const headings = Array.from(page.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(headings).toEqual([
      c().dmcaPage.agentTitle,
      c().dmcaPage.noticeTitle,
      c().dmcaPage.counterTitle,
      c().dmcaPage.repeatTitle,
    ]);
  });
});
