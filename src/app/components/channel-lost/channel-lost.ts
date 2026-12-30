import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {CrtState} from '../../services/crt-state';
import {Icon} from '../icon/icon';

@Component({
  selector: 'app-channel-lost',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="channel" data-ground="ink">
      <i aria-hidden="true"></i>
      <h1 class="display">{{ state.copy.lost.title }}</h1>
      <p class="soft">{{ state.copy.lost.body }}</p>
      <a class="action" routerLink="/">{{ state.copy.lost.home }}<app-icon name="arrow" /></a>
    </section>
  `,
  styles: `
    :host { display: block; height: 100%; }
    section { display: flex; flex-direction: column; align-items: flex-start; justify-content: flex-end; gap: 1.25rem; }
    /* The picture never opened: only the dot and its line. */
    i { width: 100%; flex: 1; background: radial-gradient(circle at 50% 50%, var(--ember) 0 9px, transparent 10px), linear-gradient(var(--ember) 0 0) 50% / 100% 2px no-repeat; }
    h1 { max-width: 12ch; font-size: clamp(2.25rem, 8cqw, 5.25rem); }
    p { font-size: 1.125rem; }
  `,
})
export class ChannelLost {
  readonly state = inject(CrtState);
}
