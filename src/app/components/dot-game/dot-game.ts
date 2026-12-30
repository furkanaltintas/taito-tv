import {isPlatformBrowser} from '@angular/common';
import {ChangeDetectionStrategy, Component, ElementRef, OnDestroy, PLATFORM_ID, afterNextRender, computed, effect, inject, signal, viewChild} from '@angular/core';
import {CrtState} from '../../services/crt-state';
import {RemoteLink} from '../../services/remote-link';
import {SoundFx} from '../../services/sound-fx';
import {GAME} from '../../data/projects';
import {BALL, BREADTH, DotMatch, INSET, PADDLE} from './dot-match';

/** The game tape. On an upright screen the court turns with it, so the paddle stays under the thumb. */
@Component({
  selector: 'app-dot-game',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'onKey($event, true)',
    '(window:keyup)': 'onKey($event, false)',
    '(window:blur)': 'pushing = 0',
  },
  template: `
    <section data-ground="ink" [class.upright]="upright()" [class.playing]="phase() === 'playing'" (pointermove)="aim($event)" (pointerdown)="aim($event)">
      <canvas #court aria-hidden="true"></canvas>
      <p class="score display" aria-hidden="true"><b>{{ score()[0] }}</b><b>{{ score()[1] }}</b></p>
      @if (phase() !== 'playing') {
        <div class="card">
          <h1 class="display">{{ heading() }}</h1>
          <p>{{ state.copy.game[touch ? 'touch' : 'how'] }}</p>
          <button #start type="button" class="action" (click)="begin()">{{ phase() === 'over' ? state.copy.game.again : state.copy.game.start }}</button>
        </div>
      }
      <p class="sr-only" aria-live="polite">{{ state.copy.game.score }}: {{ score()[0] }}, {{ score()[1] }}</p>
    </section>
  `,
  styles: `
    :host { display: block; height: 100cqh; }
    section { position: relative; height: 100%; overflow: hidden; background: var(--screen); color: var(--on-screen); --focus: var(--bone); touch-action: none; user-select: none; }
    .playing { cursor: none; }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    .score { position: absolute; inset: 6cqh 0 auto; display: flex; justify-content: center; gap: 16cqw; font-size: clamp(3rem, 13cqmin, 7rem); font-stretch: 130%; color: #55493e; font-variant-numeric: tabular-nums; pointer-events: none; }
    .upright .score { inset: 0 6cqw 0 auto; flex-direction: column-reverse; gap: 10cqh; }
    .card { position: absolute; inset: auto auto 9cqh 50%; display: grid; justify-items: center; gap: 1rem; width: min(86cqw, 30rem); padding: 1.5rem; background: var(--screen); text-align: center; translate: -50% 0; }
    .upright .card { bottom: auto; top: 50%; translate: -50% -50%; }
    h1 { font-size: clamp(2.5rem, 9cqmin, 4.5rem); font-stretch: 120%; }
    .card p { max-width: 34ch; font-weight: 500; }
  `,
})
export class DotGame implements OnDestroy {
  readonly state = inject(CrtState);
  private readonly sfx = inject(SoundFx);
  private readonly remote = inject(RemoteLink);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly court = viewChild.required<ElementRef<HTMLCanvasElement>>('court');
  readonly touch = this.isBrowser && window.matchMedia('(pointer: coarse)').matches;

  readonly phase = signal<'ready' | 'playing' | 'over'>('ready');
  readonly score = signal<readonly [number, number]>([0, 0]);
  readonly upright = signal(false);
  readonly heading = computed(() => {
    const {game} = this.state.copy;
    if (this.phase() !== 'over') return GAME.title;
    return this.score()[0] > this.score()[1] ? game.won : game.lost;
  });

  /** -1 or 1 while an arrow key is down. */
  pushing = 0;
  private match = new DotMatch();
  private wanted = BREADTH / 2;
  private trail: {along: number; across: number}[] = [];
  private frame = 0;
  private sizes: ResizeObserver | null = null;
  private box = {width: 0, height: 0};
  private last = 0;

  constructor() {
    effect(() => this.state.gameOn.set(this.phase() === 'playing'));
    afterNextRender(() => {
      // Reading the size on every frame would make the browser lay the page out again each time.
      this.sizes = new ResizeObserver(() => this.fit());
      this.sizes.observe(this.court().nativeElement);
      this.fit();
      this.loop(performance.now());
    });
  }

  ngOnDestroy(): void {
    this.state.gameOn.set(false);
    this.sizes?.disconnect();
    if (this.isBrowser) cancelAnimationFrame(this.frame);
  }

  /** Matches the drawing to the tube. Up to one and a half dots per pixel: more costs time and shows nothing on flat shapes. */
  private fit(): void {
    const canvas = this.court().nativeElement;
    const {clientWidth: width, clientHeight: height} = canvas;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    this.box = {width, height};
    this.upright.set(height > width);
    this.draw();
  }

  begin(): void {
    this.match = new DotMatch(this.match.length);
    this.trail = [];
    this.score.set([0, 0]);
    this.phase.set('playing');
    this.sfx.playBlip(520, this.state.muted());
  }

  aim(event: PointerEvent): void {
    const box = this.court().nativeElement.getBoundingClientRect();
    this.wanted = this.upright()
      ? ((event.clientX - box.left) / box.width) * BREADTH
      : ((event.clientY - box.top) / box.height) * BREADTH;
  }

  onKey(event: KeyboardEvent, down: boolean): void {
    const direction = {ArrowUp: -1, w: -1, W: -1, ArrowDown: 1, s: 1, S: 1}[event.key];
    if (!direction || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.startsWith('Arrow') && this.phase() === 'playing') event.preventDefault();
    if (down) this.pushing = direction;
    else if (this.pushing === direction) this.pushing = 0;
  }

  private loop(now: number): void {
    // On a slow device the ball takes bigger steps instead of slowing down.
    const seconds = Math.min(0.1, Math.max(0, now - this.last) / 1000);
    this.last = now;
    if (this.phase() === 'playing' && this.state.poweredOn() && !this.state.helpOpen() && !this.remote.panelOpen()) {
      this.advance(seconds);
      this.draw();
    }
    this.frame = requestAnimationFrame((next) => this.loop(next));
  }

  private advance(seconds: number): void {
    const {match} = this;
    if (this.pushing) this.wanted = Math.max(0, Math.min(BREADTH, match.player + this.pushing * 95 * seconds));
    this.trail.push({along: match.along, across: match.across});
    if (this.trail.length > 9) this.trail.shift();

    const hit = match.step(seconds, this.wanted);
    if (!hit) return;
    const muted = this.state.muted();
    if (hit === 'point' || hit === 'lost') {
      this.trail = [];
      this.score.set([...match.score]);
      this.sfx.playBlip(hit === 'point' ? 784 : 131, muted, 0.24);
      this.state.pulseAudio(0.8, 240);
      if (match.winner) this.phase.set('over');
    } else {
      this.sfx.playBlip({wall: 247, player: 494, rival: 392}[hit], muted);
      this.state.pulseAudio(0.4, 90);
    }
  }

  private draw(): void {
    const canvas = this.court().nativeElement;
    const ctx = canvas.getContext('2d');
    const {width, height} = this.box;
    if (!ctx || !width) return;
    const ratio = canvas.width / width;
    const upright = height > width;
    const unit = (upright ? width : height) / BREADTH;
    this.match.length = (upright ? height : width) / unit;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const {match} = this;
    const place = (along: number, across: number): [number, number] =>
      upright ? [across * unit, height - along * unit] : [along * unit, across * unit];
    const bar = (along: number, across: number, thick: number, long: number) => {
      const [x, y] = place(along, across);
      const [w, h] = upright ? [long * unit, thick * unit] : [thick * unit, long * unit];
      ctx.fillRect(x - w / 2, y - h / 2, w, h);
    };

    ctx.fillStyle = '#40372f';
    for (let across = 2.5; across < BREADTH; across += 5) bar(match.length / 2, across, 0.6, 2.5);
    ctx.fillStyle = '#ece3d2';
    bar(INSET - 1.3, match.player, 2.6, PADDLE);
    bar(match.length - INSET + 1.3, match.rival, 2.6, PADDLE);

    // The tube glows on for a moment where the dot has been.
    ctx.fillStyle = '#ff5c1f';
    const dots = this.state.reducedMotion() ? [] : this.trail;
    [...dots, match].forEach((dot, i) => {
      const age = dots.length - i;
      ctx.globalAlpha = age ? 0.3 * (1 - age / 10) : 1;
      ctx.beginPath();
      ctx.arc(...place(dot.along, dot.across), BALL * unit * (1 - age * 0.05), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
}
