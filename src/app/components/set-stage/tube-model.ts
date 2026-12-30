import {CanvasTexture, ClampToEdgeWrapping, Group, LinearFilter, Mesh, MeshStandardMaterial, SRGBColorSpace, ShapeGeometry} from 'three';
import {Layout} from './layout';
import {Materials} from './materials';
import {Unproject, barrel, funnel, roundedOutline} from './shapes';
import {grow} from './set-model';

const DEPTH = 34;

/** The picture tube: a phosphor layer that gives off light, sunk into a surround that slopes down to it. */
export class Tube {
  readonly group = new Group();
  /** The live picture, small. It is the emissive map of the phosphor and tints the plastic next to it. */
  readonly emission: CanvasTexture;
  private readonly phosphor: MeshStandardMaterial;

  constructor(map: HTMLCanvasElement, private readonly m: Materials) {
    this.emission = new CanvasTexture(map);
    this.emission.colorSpace = SRGBColorSpace;
    this.emission.wrapS = this.emission.wrapT = ClampToEdgeWrapping;
    this.emission.minFilter = LinearFilter;
    this.emission.generateMipmaps = false;
    this.phosphor = new MeshStandardMaterial({color: '#0a0a0c', roughness: 0.3, emissive: '#ffffff', emissiveMap: this.emission});
    m.surround.emissiveMap = this.emission;
  }

  layout(l: Layout, at: Unproject): void {
    this.group.children.forEach((child) => (child as Mesh).geometry.dispose());
    this.group.clear();
    const outline = barrel(l.tube);
    const surround = new Mesh(funnel(roundedOutline(grow(l.well, -1), 20), outline, l.tube, DEPTH, at), this.m.surround);
    surround.receiveShadow = true;

    const face = new ShapeGeometry(outline, 24);
    const position = face.getAttribute('position');
    const uv = face.getAttribute('uv');
    for (let i = 0; i < position.count; i++) {
      const [x, y] = [position.getX(i), position.getY(i)];
      uv.setXY(i, (x - l.tube.x) / l.tube.w, 1 + (y + l.tube.y) / l.tube.h);
      position.setXYZ(i, ...at(x, y, -DEPTH - 2));
    }
    this.group.add(surround, new Mesh(face, this.phosphor));
  }

  /** Brightness of the picture, 0 when the set is off. */
  shine(power: number): void {
    this.phosphor.emissiveIntensity = power * 0.8;
    this.m.surround.emissive.setScalar(power * 0.06);
  }
}
