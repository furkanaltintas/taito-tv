import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {CHANNELS} from '../../data/studio-data';
import {CrtState} from '../../services/crt-state';

/** Main navigation: a tuning scale. The dot from the logo slides to the current channel. */
@Component({
  selector: 'app-tuner',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav [attr.aria-label]="state.t().navLabel">
      <div class="scale" aria-hidden="true">
        <span class="dot" [style.transform]="'translateX(' + position() * 100 + '%)'"><i></i></span>
      </div>
      <ul>
        @for (channel of channels; track channel.id) {
          <li>
            <a [routerLink]="channel.route" [attr.aria-current]="current() === channel.id ? 'page' : null">
              {{ state.t().nav[channel.id] }}
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
  styles: `
    nav { position: relative; }
    ul, .scale { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .scale {
      height: 14px;
      background: repeating-linear-gradient(90deg, var(--plate-faint) 0 1px, transparent 1px calc((100% - 1px) / 20)) 50% 100% / 80% 6px no-repeat;
    }
    .dot { display: grid; place-items: center; height: 14px; transition: transform 420ms var(--ease-dial); }
    .dot i { width: 14px; height: 14px; border-radius: 50%; background: var(--ember); }
    a {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 34px;
      min-width: 92px;
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--plate-muted);
      transition: color 150ms;
    }
    a:hover, a[aria-current] { color: var(--plate-text); }
    a[aria-current] { font-weight: 700; }
    a:active { color: var(--ember); }
    @media (max-width: 1023px) {
      a { min-width: 0; min-height: 44px; font-size: 0.8125rem; }
    }
  `,
})
export class Tuner {
  readonly state = inject(CrtState);
  readonly channels = CHANNELS;
  readonly current = computed(() => (this.state.lost() ? null : this.state.activeChannelId()));

  /** An unknown address leaves the dot stranded between two channels. */
  readonly position = computed(() =>
    this.state.lost() ? 2.5 : CHANNELS.findIndex((ch) => ch.id === this.state.activeChannelId()),
  );
}
