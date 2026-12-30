import {RenderMode, ServerRoute} from '@angular/ssr';
import {PAGE_PATHS} from './app.routes';

export const serverRoutes: ServerRoute[] = [
  ...PAGE_PATHS.map((path) => ({path, renderMode: RenderMode.Server as const})),
  {path: 'remote/:code', renderMode: RenderMode.Server},
  {path: '**', renderMode: RenderMode.Server, status: 404},
];
