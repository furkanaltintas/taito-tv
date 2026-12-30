import {CircleGeometry, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Shape} from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Box, Layout, boxOf} from './layout';
import {Materials, drawn} from './materials';
import {plateOf} from './set-model';
import {slab} from './shapes';

interface Moving {
  el: HTMLElement;
  mesh: Group | Mesh;
}

/** Small parts: knobs, keys, the grille, screws and the maker's badge. The page's own controls drive them. */
export class Details {
  readonly group = new Group();
  private knobs: Moving[] = [];
  private keys: Moving[] = [];

  constructor(private readonly m: Materials) {}

  layout(l: Layout, room: HTMLElement): void {
    this.clear();
    this.grille(l.louvres);
    this.screws(l);
    this.badge(l);
    for (const el of room.querySelectorAll<HTMLElement>('.cabinet .dial')) this.knob(el);
    for (const el of room.querySelectorAll<HTMLElement>('.cabinet .key, section.deck .key')) if (el.offsetWidth) this.key(el);
    this.follow();
  }

  /** Copies the pose of the real controls. True while one of them is still turning. */
  follow(): boolean {
    let moving = false;
    for (const {el, mesh} of this.knobs) {
      const {a, b} = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      const angle = -Math.atan2(b, a);
      moving ||= Math.abs(angle - mesh.rotation.z) > 0.002 || !!el.getAnimations?.().length;
      mesh.rotation.z = angle;
    }
    for (const {el, mesh} of this.keys) {
      const down = el.matches(':active, .down') || el.getAttribute('aria-pressed') === 'true';
      const z = down ? 1.6 : 5;
      moving ||= Math.abs(z - mesh.position.z) > 0.05;
      mesh.position.z += (z - mesh.position.z) * 0.45;
    }
    return moving;
  }

  private knob(el: HTMLElement): void {
    const {x, y, w} = boxOf(el);
    const r = w / 2;
    const teeth = Math.round(r * 1.5);
    const rim = new Shape();
    for (let i = 0; i < teeth * 4; i++) {
      const a = (i / (teeth * 4)) * Math.PI * 2;
      const d = r - 2 - (i % 4 > 1 ? 1.7 : 0);
      if (i) rim.lineTo(Math.cos(a) * d, Math.sin(a) * d);
      else rim.moveTo(d, 0);
    }
    const height = r * 0.42;
    const grip = new Mesh(new ExtrudeGeometry(rim, {depth: height, bevelThickness: 2, bevelSize: 2, bevelOffset: -1, bevelSegments: 2}), this.m.rubber);
    const cap = new Mesh(new CylinderGeometry(r * 0.76, r * 0.8, 4, 72).rotateX(Math.PI / 2), this.m.aluminium);
    cap.position.z = height + 3;
    const face = new Mesh(new CircleGeometry(r * 0.76, 72), this.cap());
    face.position.z = height + 5.1;
    const mark = new Mesh(new RoundedBoxGeometry(r * 0.09, r * 0.34, 1.4, 2, 0.6), new MeshStandardMaterial({color: '#ece3d2', roughness: 0.5, emissive: '#ece3d2', emissiveIntensity: 0.16}));
    mark.position.set(0, r * 0.5, height + 5.4);

    const mesh = new Group();
    mesh.add(grip, cap, face, mark);
    mesh.position.set(x + r, -y - r, 2);
    mesh.traverse((part) => (part.castShadow = part.receiveShadow = true));
    this.group.add(mesh);
    this.knobs.push({el: el.querySelector('span')!, mesh});
  }

  /** Turned on a lathe: fine rings whose highlight fans out from the middle. */
  private cap(): MeshStandardMaterial {
    const texture = drawn(256, 256, (ctx) => {
      ctx.fillStyle = '#6a6e6b';
      ctx.fillRect(0, 0, 256, 256);
      const fan = ctx.createConicGradient(0.6, 128, 128);
      [0, 0.12, 0.25, 0.37, 0.5, 0.62, 0.75, 0.87, 1].forEach((at, i) => fan.addColorStop(at, i % 2 ? '#c4c8c4' : '#4b4f4c'));
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = fan;
      ctx.fillRect(0, 0, 256, 256);
      ctx.globalAlpha = 0.16;
      for (let r = 2; r < 128; r += 1.5) {
        ctx.strokeStyle = r % 3 ? '#fff' : '#000';
        ctx.beginPath();
        ctx.arc(128, 128, r, 0, 7);
        ctx.stroke();
      }
    });
    return new MeshStandardMaterial({map: texture, metalness: 0.8, roughness: 0.36});
  }

  private key(el: HTMLElement): void {
    const {x, y, w, h} = boxOf(el);
    const mesh = new Mesh(new RoundedBoxGeometry(w, h, 10, 4, 3.5), this.m.key);
    mesh.position.set(x + w / 2, -y - h / 2, 5);
    mesh.castShadow = mesh.receiveShadow = true;
    // The well it moves in.
    const gap = new Mesh(slab({x: x - 2, y: y - 2, w: w + 4, h: h + 4}, {radius: 5, depth: 1, bevel: 0.3}), this.m.recess);
    gap.position.z = 2;
    this.group.add(gap, mesh);
    this.keys.push({el, mesh});
  }

  /** Ventilation: bars over a dark opening. */
  private grille(box: Box): void {
    if (box.h < 40) return;
    const back = new Mesh(slab(box, {radius: 5, depth: 1, bevel: 0.3}), this.m.recess);
    back.position.z = 2;
    const pitch = 9;
    const count = Math.floor((box.h - 6) / pitch);
    const bars = new InstancedMesh(new RoundedBoxGeometry(box.w - 8, 4.6, 6, 3, 2), this.m.body, count);
    const top = (box.h - (count - 1) * pitch) / 2;
    for (let i = 0; i < count; i++) bars.setMatrixAt(i, new Matrix4().makeRotationX(-0.35).setPosition(box.x + box.w / 2, -box.y - top - i * pitch, 4));
    bars.castShadow = bars.receiveShadow = true;
    this.group.add(back, bars);
  }

  private screws(l: Layout): void {
    const plate = plateOf(l);
    const at: [number, number][] = [
      [plate.x + 10, plate.y + 10], [plate.x + plate.w - 10, plate.y + 10],
      [plate.x + 6, plate.y + plate.h / 2], [plate.x + plate.w - 6, plate.y + plate.h / 2],
      [l.deck.x + 8, l.deck.y + l.deck.h / 2], [l.deck.x + l.deck.w - 8, l.deck.y + l.deck.h / 2],
    ];
    at.forEach(([x, y], i) => {
      const screw = new Group();
      const head = new Mesh(new CylinderGeometry(2.7, 3.3, 1.8, 20).rotateX(Math.PI / 2), this.m.aluminium);
      const slot = new Mesh(new PlaneGeometry(4.6, 0.9), new MeshBasicMaterial({color: '#0a0b0b'}));
      slot.position.z = 1;
      screw.add(head, slot);
      screw.position.set(x, -y, 2.4);
      screw.rotation.z = 0.5 + i * 1.13;
      this.group.add(screw);
    });
  }

  /** Name plate in the middle of the lower frame: bare metal letters and the orange dot. */
  private badge({cabinet, well}: Layout): void {
    const room = cabinet.y + cabinet.h - well.y - well.h;
    const h = Math.min(room - 6, 12);
    if (h < 7) return;
    const paint = (ground: string, ink: string, dot: string) => drawn(640, 96, (ctx) => {
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, 640, 96);
      ctx.font = '850 74px "Anybody Variable", "Arial Black", sans-serif';
      if ('fontStretch' in ctx) ctx.fontStretch = 'expanded';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ink;
      const width = ctx.measureText('TAIT').width;
      const x = (640 - width - 64) / 2;
      ctx.fillText('TAIT', x, 52);
      ctx.fillStyle = dot;
      ctx.beginPath();
      ctx.arc(x + width + 36, 49, 27, 0, 7);
      ctx.fill();
    });
    const width = (h * 640) / 96;
    const face = new Mesh(new PlaneGeometry(width, h), new MeshStandardMaterial({map: paint('#1a1c1b', '#e4e2da', '#ff5c1f'), metalnessMap: paint('#000', '#ccc', '#000'), metalness: 1, bumpMap: paint('#000', '#fff', '#fff'), bumpScale: 2, roughness: 0.32}));
    const back = new Mesh(slab({x: -width / 2 - 2, y: -h / 2 - 1, w: width + 4, h: h + 2}, {radius: 2.5, depth: 1, bevel: 0.6}), this.m.aluminium);
    const badge = new Group();
    face.position.z = 0.2;
    badge.add(back, face);
    badge.position.set(well.x + well.w / 2, -(well.y + well.h + room / 2 + 1), 1.8);
    this.group.add(badge);
  }

  private clear(): void {
    this.group.traverse((part) => {
      if (part instanceof Mesh) part.geometry.dispose();
    });
    this.group.clear();
    this.knobs = [];
    this.keys = [];
  }
}
