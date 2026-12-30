import {
  Color, DirectionalLight, Group, HalfFloatType, HemisphereLight, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap, PMREMGenerator,
  PerspectiveCamera, PlaneGeometry, Scene, Vector2, WebGLRenderTarget, WebGLRenderer,
} from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {Details} from './details';
import {Layout} from './layout';
import {makeMaterials} from './materials';
import {Room} from './room-model';
import {makeSet} from './set-model';
import {Tube} from './tube-model';
import {Unproject, barrelPath} from './shapes';

/** Distance from the eye to the front of the cabinet. Far enough to keep the perspective calm. */
const EYE = 2100;

export interface Look {
  /** Average colour of the picture, linear, and its brightness. */
  light: Color;
  power: number;
  /** 1 with the studio light on. */
  lamp: number;
  eye: readonly [number, number];
}

/** The television and its room, rendered behind the page so that the live picture and controls sit exactly in place. */
export class World {
  readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera();
  private readonly composer: EffectComposer;
  private readonly bloom = new UnrealBloomPass(new Vector2(1, 1), 0.14, 0.4, 0.5);
  private readonly materials = makeMaterials();
  private readonly tube: Tube;
  private readonly details = new Details(this.materials);
  private readonly room = new Room();
  /** Everything that moves when somebody knocks on the set. */
  private readonly set = new Group();
  private shell = new Group();
  private readonly key = new DirectionalLight('#dcdedd', 1);
  private readonly fill = new HemisphereLight('#c3c6c6', '#3f3024', 1);
  private readonly head = new Vector2();
  private size: Layout | null = null;
  private lip: Path2D | null = null;
  private rim: Path2D | null = null;

  constructor(canvas: HTMLCanvasElement, map: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({canvas, antialias: false, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true});
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.composer = new EffectComposer(this.renderer, new WebGLRenderTarget(1, 1, {type: HalfFloatType, samples: 4}));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.tube = new Tube(map, this.materials);
    this.set.add(this.shell, this.tube.group, this.details.group);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.radius = 5;
    this.key.shadow.normalBias = 3;
    this.key.shadow.bias = -0.002;
    this.scene.add(this.set, this.room.group, this.key, this.key.target, this.fill);
    this.surroundings();
  }

  /** What metal and glass reflect: a dark room with a window, a lamp and a pale ceiling. */
  private surroundings(): void {
    const around = new Scene();
    const wall = (color: string, strength: number, w: number, h: number, at: [number, number, number]) => {
      const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({color: new Color(color).multiplyScalar(strength)}));
      mesh.position.set(...at);
      mesh.lookAt(0, 0, 0);
      around.add(mesh);
    };
    around.background = new Color('#0b0e10');
    wall('#dde4ea', 9, 3.4, 3, [-6, 4.4, 6]);
    wall('#ffdfb8', 7, 5, 0.7, [5, 5.5, 5]);
    wall('#97999a', 0.9, 14, 8, [0, 9, 1]);
    wall('#5a3d2a', 0.7, 16, 10, [0, -8, 3]);
    wall('#b2b3b2', 0.5, 10, 6, [0, 1, 11]);
    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(around, 0.03).texture;
    pmrem.dispose();
  }

  layout(l: Layout, ratio: number, room: HTMLElement): void {
    this.size = l;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(l.width, l.height, false);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(l.width, l.height);
    this.bloom.setSize((l.width * ratio) / 2, (l.height * ratio) / 2);

    // The eye is a little above the set, so the desk shows. The frustum is cut off-centre to
    // keep the plane of the cabinet front exactly on the page.
    this.head.set(l.width / 2, -l.height * 0.12);
    this.camera.position.set(this.head.x, this.head.y, EYE);
    const near = 500;
    const k = near / EYE;
    this.camera.projectionMatrix.makePerspective(-this.head.x * k, (l.width - this.head.x) * k, -this.head.y * k, (-l.height - this.head.y) * k, near, 3400);
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();

    const at: Unproject = (x, y, z) => {
      const s = (EYE - z) / EYE;
      return [this.head.x + (x - this.head.x) * s, this.head.y + (y - this.head.y) * s, z];
    };
    this.shell.children.forEach((child) => (child as Mesh).geometry.dispose());
    this.shell.removeFromParent();
    this.shell = makeSet(l, this.materials);
    this.set.add(this.shell);
    this.tube.layout(l, at);
    this.details.layout(l, room);
    this.room.layout(l);

    const middle = [l.width / 2, -l.height / 2] as const;
    this.key.position.set(middle[0] - 700, middle[1] + 900, 1100);
    this.key.target.position.set(middle[0], middle[1], -120);
    const reach = Math.max(l.width, l.height) * 0.72;
    Object.assign(this.key.shadow.camera, {left: -reach, right: reach, top: reach, bottom: -reach, near: 200, far: 3200});
    this.key.shadow.camera.updateProjectionMatrix();
    this.renderer.shadowMap.needsUpdate = true;
    this.lip = lipPath(l);
    this.rim = barrelPath(l.tube.w, l.tube.h);
  }

  /** The picture has changed. */
  refresh(): void {
    this.tube.emission.needsUpdate = true;
  }

  follow(): boolean {
    return this.details.follow();
  }

  /** Moves the set with the cabinet of the page. */
  knock({a, b, e, f}: DOMMatrixReadOnly): void {
    if (!this.size) return;
    const {cabinet} = this.size;
    const pivot = [cabinet.x + cabinet.w / 2, -(cabinet.y + cabinet.h / 2)];
    const angle = -Math.atan2(b, a);
    this.set.rotation.z = angle;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    this.set.position.set(pivot[0] - (pivot[0] * cos - pivot[1] * sin) + e, pivot[1] - (pivot[0] * sin + pivot[1] * cos) - f, 0);
  }

  render({light, power, lamp, eye}: Look): void {
    this.tube.shine(power);
    this.room.light(light);
    this.key.color.set('#dcdedd').lerp(WARM, lamp);
    this.key.intensity = 1.7 + lamp * 1.9;
    this.fill.intensity = 0.5 + lamp * 1.1;
    this.scene.environmentIntensity = 0.62 + lamp * 0.45;
    // Highlights slide over the metal as the visitor moves.
    this.scene.environmentRotation.set(eye[1] * 0.05, eye[0] * 0.12, 0);
    this.composer.render();
  }

  /** Lays the surround over the page's picture, whose straight edges it hides. */
  overlay(canvas: HTMLCanvasElement): void {
    if (!this.size || !this.lip) return;
    const {tube} = this.size;
    const ratio = this.renderer.getPixelRatio();
    const [w, h] = [Math.round(tube.w * ratio), Math.round(tube.h * ratio)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(w / tube.w, h / tube.h);
    ctx.clearRect(0, 0, tube.w, tube.h);
    ctx.clip(this.lip, 'evenodd');
    ctx.drawImage(this.renderer.domElement, tube.x * ratio, tube.y * ratio, tube.w * ratio, tube.h * ratio, 0, 0, tube.w, tube.h);
    // The rubber gasket between plastic and glass.
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgb(5 5 6 / 0.82)';
    ctx.stroke(this.rim!);
    ctx.restore();
  }

  dispose(): void {
    this.composer.dispose();
    this.renderer.dispose();
  }
}

const WARM = new Color('#fff0dc');

function lipPath({tube}: Layout): Path2D {
  const path = new Path2D();
  path.rect(0, 0, tube.w, tube.h);
  path.addPath(barrelPath(tube.w, tube.h));
  return path;
}
