import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { LegalService } from '@core/legal/legal.service';
import { legalDocument, version } from '@core/legal/legal.testing';
import { LegalIndexComponent } from './legal-index.component';

describe('LegalIndexComponent', () => {
  function create(documents: ReturnType<typeof legalDocument>[]) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: LegalService, useValue: { documents: () => of(documents) } }],
    });
    const fixture = TestBed.createComponent(LegalIndexComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const group = (audience: string) => page.querySelector(`[data-role="legal-group-${audience}"]`);
    return { page, group };
  }

  it('agrupa los documentos por a quién le tocan', () => {
    const { group } = create([
      legalDocument('terms'),
      legalDocument('portal-terms', { audience: 'Clients' }),
      legalDocument('privacy', { audience: 'Everyone' }),
    ]);

    expect(group('Offices')!.querySelector('a')!.getAttribute('href')).toBe('/legal/terms');
    expect(group('Offices')!.textContent).toContain('In effect since December 8, 2026');
    expect(group('Offices')!.textContent).not.toContain('privacy');
    expect(group('Clients')!.textContent).toContain('portal-terms (en)');
    expect(group('Everyone')!.textContent).toContain('privacy (en)');
  });

  it('un documento nuevo que aún no rige lleva a la versión anunciada', () => {
    const { group } = create([legalDocument('billing', { current: null, next: version('2027-02-01') })]);

    expect(group('Offices')!.querySelector('a')!.getAttribute('href')).toBe('/legal/billing/2027-02-01');
    expect(group('Offices')!.textContent).toContain('Takes effect on February 1, 2027');
  });

  it('sin documentos lo dice', () => {
    expect(create([]).page.textContent).toContain('There are no published documents yet.');
  });
});
