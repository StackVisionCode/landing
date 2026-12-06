import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Avatar del equipo de producto: el logo en vez de las iniciales de una persona. */
@Component({
  selector: 'app-team-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <span
      class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-white"
      aria-hidden="true"
      data-testid="team-avatar"
    >
      <img src="img/logo-mark.png" alt="" class="h-6 w-auto" />
    </span>
  `,
})
export class TeamAvatarComponent {}
