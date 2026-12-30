import {ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, effect, inject, untracked, viewChild} from '@angular/core';
import {Color, SRGBColorSpace} from 'three';
import {CrtState} from '../../services/crt-state';
import {PictureLight} from '../../services/picture-light';
import {RemoteLink} from '../../services/remote-link';
import {Stage} from '../../services/stage';
import {TapeWind} from '../../services/tape-wind';
import {measure} from './layout';
import {World} from './world';

/** Seconds per frame above which the machine is struggling. */
const SLOW = 0.034;
const WHITE = new Color();

/**
 * Renders the television with physically based materials behind the page. The page keeps the picture,
 * the text and every control; this only draws, and only when something in the scene changes.
 */
@Component({
  selector: 'app-set-stage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'aria-hidden': 'true', '[class.ready]': 'stage.ready()'},
  template: `<canvas #view></canvas>`,
  styles: `
    :host { position: absolute; inset: 0; z-index: -1; opacity: 0; pointer-events: none; transition: opacity 500ms; }
    :host(.ready) { opacity: 1; }
    canvas { display: block; width: 100%; height: 100%; }
  `,
})
export class SetStage implements OnDestroy {
  readonly stage = inject(Stage);
  private readonly state = inject(CrtState);
  private readonly picture = inject(PictureLight);
  private readonly remote = inject(RemoteLink);
  private readonly wind = inject(TapeWind);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly view = viewChild.required<ElementRef<HTMLCanvasElement>>('view');

  private world: World | null = null;
  private observers: {disconnect(): void}[] = [];
  private frame = 0;
  private stale = true;
  /** Frames are drawn until this time, for motion that the page runs by itself. */
  private busyUntil = 0;
  private lastFrame = 0;
  private strain = 0;
  private opened = 0;
  private cheap = false;
  private readonly now = {light: new Color(0, 0, 0), power: 0, lamp: 0};
  private readonly goal = new Color();

  constructor() {
    afterNextRender(() => void this.open());
    effect(() => {
      this.picture.version();
      this.world?.refresh();
      this.request();
    });
    effect(() => {
      this.picture.power();
      this.state.lightingMode();
      this.request();
    });
    effect(() => {
      this.state.pointerX();
      this.state.pointerY();
      if (!this.cheap) this.request();
    });
    // Knobs turn and keys move for a moment after these change.
    effect(() => {
      this.state.activeChannelId();
      this.state.displayMode();
      this.state.muted();
      this.state.poweredOn();
      this.wind.direction();
      this.remote.held();
      this.remote.phones();
      untracked(() => this.stir());
    });
  }

  ngOnDestroy(): void {
    this.close();
  }

  private async open(): Promise<void> {
    const map = this.picture.map;
    if (!map) return;
    try {
      // The badge is lettered in the site's own typeface.
      await document.fonts?.load('850 74px "Anybody Variable"').catch(() => undefined);
      this.world = new World(this.view().nativeElement, map);
    } catch {
      // The drawn television stays.
      this.stage.slow.set(true);
      return;
    }
    const room = this.room;
    const again = () => {
      this.stale = true;
      this.request();
    };
    const sizes = new ResizeObserver(again);
    for (const el of [room, ...room.querySelectorAll('.cabinet, .tube, section.deck')]) sizes.observe(el);
    // Keys come and go with the tape.
    const parts = new MutationObserver(again);
    parts.observe(room.querySelector('section.deck')!, {childList: true, subtree: true});
    this.observers = [sizes, parts];
    room.addEventListener('pointerdown', this.stir);
    window.addEventListener('pointerup', this.stir);
    this.view().nativeElement.addEventListener('webglcontextlost', this.close);
    this.request();
  }

  private readonly close = (): void => {
    cancelAnimationFrame(this.frame);
    this.stage.ready.set(false);
    this.observers.forEach((observer) => observer.disconnect());
    this.observers = [];
    this.room?.removeEventListener('pointerdown', this.stir);
    window.removeEventListener?.('pointerup', this.stir);
    this.world?.dispose();
    this.world = null;
  };

  private readonly stir = (): void => {
    this.busyUntil = performance.now() + 520;
    this.request();
  };

  private get room(): HTMLElement {
    return this.host.parentElement!;
  }

  private request(): void {
    if (this.world && !this.frame) this.frame = requestAnimationFrame((time) => this.draw(time));
  }

  private draw(time: number): void {
    this.frame = 0;
    const {world} = this;
    if (!world) return;
    if (this.stale) {
      const layout = measure(this.room);
      // A narrow window shows almost nothing but the picture.
      if (!layout) {
        this.stage.ready.set(false);
        return;
      }
      this.stale = false;
      world.layout(layout, this.cheap ? 1 : Math.min(window.devicePixelRatio || 1, 1.75), this.room);
    }
    const settling = this.settle();
    const turning = world.follow();
    const cabinet = this.room.querySelector('.cabinet');
    const knocked = !!cabinet?.getAnimations?.().length;
    world.knock(new DOMMatrixReadOnly(knocked ? getComputedStyle(cabinet).transform : 'none'));
    const eye = this.state.reducedMotion() || this.cheap ? ([0, 0] as const) : ([this.state.pointerX(), this.state.pointerY()] as const);
    world.render({...this.now, eye});
    const lip = this.room.querySelector<HTMLCanvasElement>('canvas.lip');
    if (lip && !knocked) world.overlay(lip);
    if (!this.stage.ready()) this.opened = performance.now();
    this.stage.ready.set(true);

    const running = settling || turning || knocked || performance.now() < this.busyUntil;
    this.watchPace(running ? time : 0);
    if (running) this.request();
  }

  /** The light of the room follows the picture with the lag of an eye. True while it is still changing. */
  private settle(): boolean {
    const [r, g, b] = this.picture.mean();
    const power = this.picture.power();
    const lamp = this.state.lightingMode() === 'studio' ? 1 : 0;
    this.goal.setRGB(r, g, b, SRGBColorSpace);
    // Even a pure colour on a tube has some white in it.
    const white = Math.max(this.goal.r, this.goal.g, this.goal.b) * 0.16;
    this.goal.multiplyScalar(0.84).add(WHITE.setScalar(white));
    // The eye adapts: a white page lights the room more than an orange one, but not five times more.
    const luminance = this.goal.r * 0.2126 + this.goal.g * 0.7152 + this.goal.b * 0.0722;
    this.goal.multiplyScalar((power * 0.4) / (0.26 + luminance * 1.25));
    const {now, goal} = this;
    const rest = Math.abs(goal.r - now.light.r) + Math.abs(goal.g - now.light.g) + Math.abs(goal.b - now.light.b) + Math.abs(power - now.power) + Math.abs(lamp - now.lamp);
    const pace = rest < 0.004 || this.state.reducedMotion() ? 1 : 0.2;
    now.light.lerp(goal, pace);
    now.power += (power - now.power) * pace;
    now.lamp += (lamp - now.lamp) * pace;
    return pace < 1;
  }

  /** If consecutive frames keep coming late, first the resolution goes, then the whole scene. */
  private watchPace(time: number): void {
    const took = this.lastFrame && time ? (time - this.lastFrame) / 1000 : 0;
    this.lastFrame = time;
    // Counted in late seconds, so that a very slow machine is spared soon. The first frames still compile shaders.
    if (!took || performance.now() - this.opened < 1500) return;
    this.strain = took > SLOW ? this.strain + took : Math.max(0, this.strain - took);
    if (this.strain < 0.9) return;
    this.strain = 0;
    if (this.cheap) {
      this.stage.slow.set(true);
      this.close();
    } else {
      this.cheap = this.stale = true;
    }
  }
}
