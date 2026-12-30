import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {CrtState} from '../../services/crt-state';
import {Icon} from '../icon/icon';

@Component({
  selector: 'app-channel-about',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="channel" data-ground="bone">
      <h1 class="display">{{ state.copy.about.title }}</h1>
      <div class="intro">
        <img
          src="/images/studio-poster-640.webp"
          width="640"
          height="857"
          [alt]="state.copy.about.posterAlt"
        />
        <div class="text">
          <p>{{ state.copy.about.p1 }}</p>
          <p>{{ state.copy.about.p2 }}</p>
          <a class="action" routerLink="/contact">{{ state.copy.about.cta }}<app-icon name="arrow" /></a>
        </div>
      </div>
      <h2 class="display">{{ state.copy.about.doTitle }}</h2>
      <dl>
        @for (item of state.copy.about.does; track $index) {
          <div><dt>{{ item[0] }}</dt><dd>{{ item[1] }}</dd></div>
        }
      </dl>
    </section>
  `,
  styles: `
    h1 { max-width: 17ch; font-size: clamp(2.25rem, 7.6cqw, 5.25rem); font-stretch: 92%; }
    .intro { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: clamp(1.5rem, 5cqw, 4rem); align-items: end; margin: clamp(2rem, 5cqw, 3.5rem) 0 clamp(3rem, 8cqw, 5.5rem); }
    img { width: 100%; height: auto; }
    .text { display: grid; justify-items: start; gap: 1.25rem; font-size: clamp(1.0625rem, 1.9cqw, 1.25rem); line-height: 1.55; text-wrap: pretty; }
    .text .action { margin-top: 0.5rem; font-size: 1rem; }
    h2 { margin-bottom: 1.25rem; font-size: clamp(1.75rem, 4.6cqw, 3rem); font-stretch: 92%; }
    dl div { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 0.25rem clamp(1.5rem, 5cqw, 4rem); padding: 1rem 0; border-top: 2px solid var(--on-screen); }
    dt { font-size: 1.1875rem; font-weight: 750; }
    dd { max-width: 46ch; }
    @container tube (max-width: 620px) {
      .intro, dl div { grid-template-columns: 1fr; }
      img { width: 70%; }
    }
  `,
})
export class ChannelAbout {
  readonly state = inject(CrtState);
}
