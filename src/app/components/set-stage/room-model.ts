import {BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, RectAreaLight} from 'three';
import {RectAreaLightUniformsLib} from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import {Layout} from './layout';
import {drawn, wood} from './materials';

export const WALL = -250;

/** The slatted wall and the desk, and the light the picture throws on them. */
export class Room {
  readonly group = new Group();
  /** Shines back at the wall, as light does that leaves the set on every side. */
  private readonly halo = new RectAreaLight('#fff', 0, 1, 1);
  /** Hangs along the front of the set, below the picture, and falls on the desk. */
  private readonly spill = new RectAreaLight('#fff', 0, 1, 1);
  private readonly wall = new MeshStandardMaterial({color: '#49504f', roughness: 0.62, bumpMap: wood(false), bumpScale: 0.6});
  /** Oiled walnut. The thin varnish picks up the picture as a long soft reflection. */
  private readonly desk: MeshPhysicalMaterial;
  private readonly solid = new Group();

  constructor() {
    RectAreaLightUniformsLib.init();
    const across = wood(true);
    this.desk = new MeshPhysicalMaterial({color: '#6d4a33', roughness: 0.5, roughnessMap: across, bumpMap: across, bumpScale: 1.4, clearcoat: 0.35, clearcoatRoughness: 0.28});
    this.group.add(this.solid, this.halo, this.spill);
  }

  layout(l: Layout): void {
    this.solid.children.forEach((child) => (child as Mesh).geometry.dispose());
    this.solid.clear();
    const floor = -(l.deck.y + l.deck.h);
    const span = l.width * 1.5;

    const wall = new Mesh(slats(span, l.height * 1.6), this.wall);
    wall.position.set(l.width / 2, floor - 20, WALL);
    wall.receiveShadow = true;

    const top = new PlaneGeometry(span, 900).rotateX(-Math.PI / 2);
    const uv = top.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * span, uv.getY(i) * 900);
    const desk = new Mesh(top, this.desk);
    desk.position.set(l.width / 2, floor, WALL + 450);
    desk.receiveShadow = true;

    // Where the set stands, no light gets in between.
    const contact = new Mesh(new PlaneGeometry(l.deck.w * 1.14, 330).rotateX(-Math.PI / 2), new MeshBasicMaterial({transparent: true, depthWrite: false, map: soft()}));
    contact.position.set(l.deck.x + l.deck.w / 2, floor + 0.6, -90);
    this.solid.add(wall, desk, contact);

    const {cabinet} = l;
    const x = cabinet.x + cabinet.w / 2;
    const y = -(cabinet.y + cabinet.h / 2);
    this.halo.width = cabinet.w * 0.92;
    this.halo.height = cabinet.h * 0.86;
    this.halo.position.set(x, y, WALL + 128);
    this.halo.lookAt(x, y, WALL - 100);

    const middle = l.tube.x + l.tube.w / 2;
    const sill = -(l.well.y + l.well.h) + 30;
    this.spill.width = l.tube.w;
    this.spill.height = 260;
    this.spill.position.set(middle, sill, 135);
    this.spill.rotation.set(-Math.PI / 2, 0, 0);
  }

  /** Average colour of the picture in linear light, already scaled by its brightness. */
  light(color: Color): void {
    this.halo.color.copy(color);
    this.halo.intensity = 5.5;
    this.spill.color.copy(color);
    this.spill.intensity = 1.9;
  }
}

/** Vertical battens with rounded edges and a deep gap, as one mesh. */
function slats(width: number, height: number): BufferGeometry {
  const pitch = 38;
  const count = Math.ceil(width / pitch / 2) * 2;
  // One batten from left to right: x, depth, and the direction its surface faces.
  const profile = [[0, -16, 0, 1], [7, -16, 0, 1], [7, -16, -1, 0], [7, -4, -1, 0], [8.2, -1.2, -0.7, 0.7], [11, 0, 0, 1], [34, 0, 0, 1], [36.8, -1.2, 0.7, 0.7], [38, -4, 1, 0], [38, -16, 1, 0]];
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < count; i++) {
    const left = (i - count / 2) * pitch;
    profile.forEach(([x, z, nx, nz], k) => {
      for (const y of [0, height]) {
        position.push(left + x, y, z);
        normal.push(nx, 0, nz);
        // Every batten was sawn from another part of the plank.
        uv.push(left + x + ((i * 7919) % 400), y + ((i * 104729) % 900));
      }
      if (!k) return;
      const a = (i * profile.length + k) * 2;
      index.push(a - 2, a, a + 1, a - 2, a + 1, a - 1);
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

function soft() {
  return drawn(256, 64, (ctx) => {
    ctx.filter = 'blur(9px)';
    ctx.fillStyle = 'rgb(0 0 0 / 0.85)';
    ctx.fillRect(18, 14, 220, 36);
  });
}
