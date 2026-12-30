import {Routes} from '@angular/router';
import {PROJECTS} from './data/projects';

/** Pages without a component of their own: App draws the channel that matches the URL. */
export const PAGE_PATHS = [
  '',
  'work',
  ...PROJECTS.map((project) => `work/${project.id}`),
  'about',
  'lab',
  'contact',
];

export const routes: Routes = [
  ...PAGE_PATHS.map((path) => ({path, pathMatch: 'full' as const, children: []})),
  {path: '**', children: []},
];
