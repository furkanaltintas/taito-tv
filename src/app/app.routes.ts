import {Routes} from '@angular/router';

export const routes: Routes = [
  {path: '', pathMatch: 'full', children: []},
  {path: 'work', children: []},
  {path: 'about', children: []},
  {path: 'lab', children: []},
  {path: 'contact', children: []},
  {path: '**', redirectTo: ''},
];
