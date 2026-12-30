import {ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, effect, inject, viewChild} from '@angular/core';
import {CrtState} from '../../services/crt-state';
import {PictureLight} from '../../services/picture-light';
import {RemoteLink} from '../../services/remote-link';
import {SetFault} from '../../services/set-fault';
import {Stage} from '../../services/stage';
import {TapeWind} from '../../services/tape-wind';
import {overlay} from '../set-stage/lip';
import {boxOf, measure} from '../set-stage/layout';
import {Color, bloomOf, roomLight} from './colour';
import {Print} from './print';

/** Time between two steps of a fade. */
const STEP = 60;

/**
 * The rendered television for browsers without WebGL: photographs of it, taken in the dark, by the light
 * of the picture and by the lamp. They are laid out to the page and lit by the live picture.
 */
@Component({
  selector: 'app-set-print',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'aria-hidden': 'true', '[class.ready]': 'stage.printed()'},
  template: `<canvas #view></canvas>`,
  styles: `
    :host { position: absolute; inset: 0; z-index: -1; opacity: 0; pointer-events: none; transition: opacity 300ms; }
    :host(.ready) { opacity: 1; }
    canvas { display: block; width: 100%; height: 100%; }
  `,
})
export class SetPrint implements OnDestroy {
  readonly stage = inject(Stage);
  private readonly state = inject(CrtState);
  private readonly picture = inject(PictureLight);
  private readonly remote = inject(RemoteLink);
  private readonly wind = inject(TapeWind);
  private readonly fault = inject(SetFault);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly view = viewChild.required<ElementRef<HTMLCanvasElement>>('view');

  private readonly print = new Print();
  private readonly photos = new Map<string, HTMLImageElement>();
  private observers: {disconnect(): void}[] = [];
  private frame = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private stale = true;
  private light: Color = [0, 0, 0];

  constructor() {
    afterNextRender(() => void this.open());
    effect(() => {
      this.picture.version();
      this.picture.power();
      this.state.lightingMode();
      this.state.muted();
      this.wind.direction();
      this.remote.held();
      this.remote.phones();
      this.request();
    });
    effect(() => {
      if (this.fault.knocks()) requestAnimationFrame(() => this.sway());
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
    clearTimeout(this.timer);
    this.observers.forEach((observer) => observer.disconnect());
    this.room.removeEventListener('pointerdown', this.request);
    window.removeEventListener('pointerup', this.request);
  }

  private async open(): Promise<void> {
    await Promise.all(['off', 'light', 'glow'].map((name) => this.photo(name)));
    if (this.photos.size < 3) return;
    const {room} = this;
    const again = () => {
      this.stale = true;
      this.request();
    };
    const sizes = new ResizeObserver(again);
    for (const el of [room, ...room.querySelectorAll('.cabinet, .tube, section.deck')]) sizes.observe(el);
    const parts = new MutationObserver(again);
    parts.observe(room.querySelector('section.deck')!, {childList: true, subtree: true});
    this.observers = [sizes, parts];
    room.addEventListener('pointerdown', this.request);
    window.addEventListener('pointerup', this.request);
    this.request();
  }

  private async photo(name: string): Promise<void> {
    await new Promise<void>((done) => {
      const image = new Image();
      image.onload = () => {
        this.photos.set(name, image);
        done();
      };
      // Without the photograph the drawn television stays.
      image.onerror = () => done();
      image.src = `images/set/${name}.webp`;
    });
  }

  private get room(): HTMLElement {
    return this.host.parentElement!;
  }

  private readonly request = (): void => {
    if (this.observers.length && !this.frame) this.frame = requestAnimationFrame(() => this.draw());
  };

  /** Follows the cabinet while it shakes from a knock. */
  private sway(): void {
    const canvas = this.view().nativeElement;
    const cabinet = this.room.querySelector<HTMLElement>('.cabinet');
    const shaking = !!cabinet?.getAnimations?.().length;
    canvas.style.transform = shaking ? getComputedStyle(cabinet!).transform : '';
    if (!shaking) return;
    const {x, y, w, h} = boxOf(cabinet!);
    canvas.style.transformOrigin = `${x + w / 2}px ${y + h / 2}px`;
    requestAnimationFrame(() => this.sway());
  }

  private draw(): void {
    this.frame = 0;
    clearTimeout(this.timer);
    const layout = measure(this.room);
    if (!layout) {
      this.stage.printed.set(false);
      return;
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    if (this.stale) this.print.layout(layout, ratio, this.room);
    this.stale = false;

    const lamp = this.state.lightingMode() === 'studio';
    if (lamp && !this.photos.has('lamp')) void this.photo('lamp').then(this.request);
    const goal = roomLight(this.picture.mean(), this.picture.power());
    const near = goal.every((c, i) => Math.abs(c - this.light[i]) < 0.01);
    const pace = near || this.state.reducedMotion() || !this.stage.printed() ? 1 : 0.45;
    this.light = this.light.map((c, i) => c + (goal[i] - c) * pace) as Color;

    const canvas = this.view().nativeElement;
    const [off, light, glow, day] = ['off', 'light', 'glow', 'lamp'].map((name) => this.photos.get(name)!);
    this.print.paint(canvas, {dark: (lamp && day) || off, light, glow}, this.light, bloomOf(this.picture.mean(), this.picture.power()));
    const lip = this.room.querySelector<HTMLCanvasElement>('canvas.lip');
    if (lip) overlay(lip, canvas, layout.tube, ratio);
    this.stage.printed.set(true);
    if (pace < 1) this.timer = setTimeout(this.request, STEP);
  }
}
