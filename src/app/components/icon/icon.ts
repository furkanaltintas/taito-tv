import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

const PATHS = {
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  close: 'M6 6l12 12M18 6L6 18',
  copy: 'M9 9h10v10H9zM15 9V5H5v10h4',
  eject: 'M6 14l6-7 6 7zM6 18h12',
  forward: 'M4 6l8 6-8 6zM12 6l8 6-8 6z',
  help: 'M8 8.500a4 4 0 1 1 5.6 3.650C12.5 12.7 12 13.4 12 15M12 17.500v2.2',
  lamp: 'M9 4h6l4 9H5zM12 13v6M8 20h8',
  next: 'M6 6l8 6-8 6zM17 6v12',
  pause: 'M9 6v12M15 6v12',
  phone: 'M7 3h10v18H7zM10.5 18h3',
  play: 'M8 5.5l10 6.5-10 6.5z',
  power: 'M12 4v8M7.5 7a7 7 0 1 0 9 0',
  prev: 'M18 6l-8 6 8 6zM7 6v12',
  remote: 'M8 3h8v18H8zM12 6.500v1.500M10.500 12h3M10.500 15.500h3',
  reset: 'M5 5v5h5M5.6 10A7 7 0 1 1 5 13',
  rewind: 'M20 6l-8 6 8 6zM12 6l-8 6 8 6z',
  sound: 'M4 10v4h3.5L12 18V6L7.500 10zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
  soundOff: 'M4 10v4h3.5L12 18V6L7.500 10zM16 10l4 4M20 10l-4 4',
} as const;

export type IconName = keyof typeof PATHS;

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="path()" /></svg>`,
  styles: `
    :host { display: inline-flex; flex: none; width: 1.25em; height: 1.25em; }
    svg { width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linejoin: round; }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly path = computed(() => PATHS[this.name()]);
}
