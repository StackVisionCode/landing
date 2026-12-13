import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { routes } from '../../../app.routes';
import { AccountAcceptTermsComponent } from './account-accept-terms.component';

describe('AccountAcceptTermsComponent', () => {
  it('links to a terms page that exists on the site', () => {
    TestBed.configureTestingModule({
      imports: [AccountAcceptTermsComponent],
      providers: [provideRouter([]), provideHttpClient()],
    });
    const { termsUrl } = TestBed.createComponent(AccountAcceptTermsComponent).componentInstance;

    const path = new URL(termsUrl).pathname.slice(1);
    expect(routes.map(route => route.path)).toContain(path);
  });
});
