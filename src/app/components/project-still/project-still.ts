import {ChangeDetectionStrategy, Component, inject, input} from '@angular/core';
import {Project} from '../../data/projects';
import {CrtState} from '../../services/crt-state';

@Component({
  selector: 'app-project-still',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (project().still; as still) {
      <img
        [src]="'/images/' + still + '-1200.webp'"
        [srcset]="'/images/' + still + '-640.webp 640w, /images/' + still + '-1200.webp 1200w'"
        [sizes]="sizes()"
        [alt]="project().alt[state.lang()]"
        [attr.loading]="eager() ? 'eager' : 'lazy'"
        [attr.fetchpriority]="eager() ? 'high' : null"
      />
    } @else {
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" [attr.aria-label]="project().alt[state.lang()]">
        <rect width="400" height="300" fill="#26201b" />
        @for (radius of grooves; track radius) {
          <circle cx="250" cy="150" [attr.r]="radius" />
        }
        <circle class="label" cx="250" cy="150" r="40" />
        <circle class="hole" cx="250" cy="150" r="4" />
      </svg>
    }
  `,
  styles: `
    :host { display: block; overflow: hidden; background: #26201b; }
    img, svg { width: 100%; height: 100%; object-fit: cover; }
    circle { fill: none; stroke: #6d6255; stroke-width: 1; }
    .label { fill: var(--ember); stroke: none; }
    .hole { fill: var(--ink); stroke: none; }
  `,
})
export class ProjectStill {
  readonly state = inject(CrtState);
  readonly project = input.required<Project>();
  readonly sizes = input('100vw');
  readonly eager = input(false);
  readonly grooves = Array.from({length: 17}, (_, i) => 58 + i * 7);
}
