import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { LegalService } from '@core/legal/legal.service';
import { legalDocument, version } from '@core/legal/legal.testing';
import { LegalHistoryComponent } from './legal-history.component';

describe('LegalHistoryComponent', () => {
  it('lista todas las versiones con sus fechas y marca la vigente', async () => {
    const history = vi.fn(() =>
      of({
        document: legalDocument('terms'),
        versions: [version('2099-02-01'), version('2026-12-08'), version('2025-01-01', { effectiveUntilUtc: '2026-12-08T05:00:00Z' })],
      }),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'legal/:slug/history', component: LegalHistoryComponent }]),
        { provide: LegalService, useValue: { history } },
      ],
    });
    const harness = await RouterTestingHarness.create('/legal/terms/history');
    const rows = Array.from(harness.routeNativeElement!.querySelectorAll('li'), row => row.textContent!.replace(/\s+/g, ' ').trim());

    expect(history).toHaveBeenCalledWith('terms');
    expect(rows[0]).toContain('Takes effect on February 1, 2099');
    expect(rows[1]).toContain('In effect since December 8, 2026');
    expect(rows.map(row => row.endsWith('In effect'))).toEqual([false, true, false]);
    expect(rows[2]).toContain('January 1, 2025 – December 8, 2026');
    expect(harness.routeNativeElement!.querySelector('li a')!.getAttribute('href')).toBe('/legal/terms/2099-02-01');
  });
});
