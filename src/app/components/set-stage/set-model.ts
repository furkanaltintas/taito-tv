import {Group, Mesh} from 'three';
import {Box, Layout} from './layout';
import {Materials} from './materials';
import {slab} from './shapes';

export const grow = ({x, y, w, h}: Box, by: number): Box => ({x: x - by, y: y - by, w: w + by * 2, h: h + by * 2});

/** The aluminium plate behind the controls. */
export function plateOf({cabinet, well, panel}: Layout): Box {
  const x = well.x + well.w + 9;
  return {x, y: panel.y - 5, w: cabinet.x + cabinet.w - 9 - x, h: panel.h + 10};
}

/** Cabinet and deck: moulded shells, a metal trim round the picture and a metal plate for the controls. */
export function makeSet(l: Layout, m: Materials): Group {
  const set = new Group();
  const add = (mesh: Mesh, z = 0) => {
    mesh.position.z = z;
    mesh.castShadow = mesh.receiveShadow = true;
    set.add(mesh);
  };
  const wellHole = {box: grow(l.well, -2), radius: 20};

  add(new Mesh(slab(l.cabinet, {radius: 16, depth: 210, bevel: 5, holes: [wellHole]}), [m.body, m.edge]));
  add(new Mesh(slab(grow(l.well, 2.5), {radius: 23, depth: 3, bevel: 1.2, holes: [{box: grow(l.well, -0.5), radius: 20}]}), m.aluminium), 1.4);
  add(new Mesh(slab(plateOf(l), {radius: 9, depth: 2, bevel: 1.2}), m.faceplate), 1.6);

  add(new Mesh(slab(l.deck, {radius: 7, depth: 190, bevel: 3}), [m.body, m.edge]));
  const openings = [l.slot, ...(l.counter ? [l.counter] : [])];
  for (const box of openings) {
    add(new Mesh(slab(grow(box, 3), {radius: 6, depth: 2, bevel: 1, holes: [{box, radius: 4}]}), m.aluminium), 1.8);
  }
  return set;
}
