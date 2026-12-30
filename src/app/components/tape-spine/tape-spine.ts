import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {Project} from '../../data/projects';
import {ProjectStill} from '../project-still/project-still';

/** The long edge of a cassette: what you see of it once it sits in the deck. */
@Component({
  selector: 'app-tape-spine',
  imports: [ProjectStill],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sticker">
      <app-project-still [project]="project()" [eager]="true" sizes="120px" />
      <b>{{ project().title }}</b>
      <span>{{ project().year }}</span>
    </div>
  `,
  styles: `
    /* Two moulded halves that meet in a seam, with grip ridges at both ends. */
    :host {
      display: block;
      width: 100%;
      height: 100%;
      padding: 5px 9.5%;
      border-radius: 3px;
      background:
        repeating-linear-gradient(90deg, #0d0c0b 0 2px, #37322d 2px 3px, #26221f 3px 5px) 2.4% 50% / 20px 58% no-repeat,
        repeating-linear-gradient(90deg, #0d0c0b 0 2px, #37322d 2px 3px, #26221f 3px 5px) 97.6% 50% / 20px 58% no-repeat,
        linear-gradient(transparent calc(50% - 1px), #0b0a09 calc(50% - 1px) 50%, #45403a 50% calc(50% + 1px), transparent calc(50% + 1px)),
        linear-gradient(#3a3530, #282420 14%, #211d1a 80%, #141210);
      box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.16), inset 0 -1px 0 #000;
    }
    /* Paper label, sunk into the shell. */
    .sticker {
      display: flex;
      align-items: center;
      gap: 10px;
      height: 100%;
      overflow: hidden;
      padding-right: 10px;
      border-radius: 1.5px;
      background: linear-gradient(var(--ember) 0 0) 0 100% / 100% 3px no-repeat, linear-gradient(#f1e9d9, #e3d9c6);
      box-shadow: 0 0 0 1px #0c0b0a, 0 1px 0 1px rgb(255 255 255 / 0.12);
      color: var(--ink);
      white-space: nowrap;
    }
    app-project-still { flex: none; width: 23%; height: 100%; }
    b { flex: 1; min-width: 0; overflow: hidden; padding-bottom: 2px; font-family: var(--font-display); font-size: 1.125rem; font-weight: 850; font-stretch: 75%; line-height: 1.2; }
    span { padding-bottom: 2px; font-size: 0.8125rem; font-weight: 600; font-variant-numeric: tabular-nums; }
  `,
})
export class TapeSpine {
  readonly project = input.required<Project>();
}
