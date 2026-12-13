import { TestBed } from '@angular/core/testing';
import { AUTH_BOT_WIDGET_FACTORY, BotCheckComponent } from './bot-check.component';

describe('BotCheckComponent', () => {
  it('is a block, so the form spacing separates it from the field above', () => {
    const widget = {
      mount: async () => undefined,
      next: () => new Promise<string | null>(() => undefined),
      reset: () => undefined,
      destroy: () => undefined,
    };
    TestBed.configureTestingModule({
      providers: [{ provide: AUTH_BOT_WIDGET_FACTORY, useValue: () => widget }],
    });
    const fixture = TestBed.createComponent(BotCheckComponent);
    fixture.componentRef.setInput('siteKey', 'site');
    fixture.componentRef.setInput('action', 'auth');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).classList).toContain('block');
  });
});
