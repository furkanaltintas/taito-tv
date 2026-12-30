import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {Project} from '../../data/projects';

/** The long edge of a cassette: what you see of it once it sits in the deck. */
@Component({
  selector: 'app-tape-spine',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <i [class.spin]="spinning()"></i>
    <span><b>{{ project().title }}</b> {{ project().year }}</span>
    <i [class.spin]="spinning()"></i>
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 12px; width: 100%; height: 100%; padding: 0 10px; border-radius: 3px; background: linear-gradient(#35312d, #211e1b 30%, #191614); box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.14); font-size: 0.875rem; }
    span { flex: 1; min-width: 0; overflow: hidden; border-radius: 2px; background: var(--bone); color: var(--ink); line-height: 26px; text-align: center; text-overflow: ellipsis; white-space: nowrap; }
    i { flex: none; width: 22px; height: 22px; border-radius: 50%; background: radial-gradient(circle, #0a0b0b 0 26%, transparent 27%), repeating-conic-gradient(#8a857a 0 22deg, #2a2724 22deg 60deg); }
    .spin { animation: reel 3.6s linear infinite; }
    @keyframes reel { to { rotate: 360deg; } }
  `,
})
export class TapeSpine {
  readonly project = input.required<Project>();
  readonly spinning = input(false);
}
