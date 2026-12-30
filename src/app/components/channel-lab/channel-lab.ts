import {isPlatformBrowser} from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {CrtState} from '../../services/crt-state';
import {SoundFx} from '../../services/sound-fx';
import {Icon} from '../icon/icon';

type WaveMode = 'sine' | 'lissajous' | 'harmonic' | 'scanwave';

interface SynthKey {
  note: string;
  freq: number;
  /** Letter on the computer keyboard that plays the note. */
  key: string;
}

@Component({
  selector: 'app-channel-lab',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'(window:keydown)': 'onKeydown($event)'},
  template: `
    <section class="channel" data-ground="ink">
      <header>
        <h1 class="display">{{ state.copy.lab.title }}</h1>
        <p class="soft">{{ state.copy.lab.note }}</p>
        <div class="tools">
          <button type="button" class="tool" (click)="toggleSynthAudio()" [attr.aria-label]="soundLabel()" [title]="soundLabel()"><app-icon [name]="synthEnabled() ? 'sound' : 'soundOff'" /></button>
          <button type="button" class="tool" (click)="togglePause()" [attr.aria-label]="pauseLabel()" [title]="pauseLabel()"><app-icon [name]="paused() ? 'play' : 'pause'" /></button>
          <button type="button" class="tool" (click)="resetDefaults()" [attr.aria-label]="state.copy.lab.reset" [title]="state.copy.lab.reset"><app-icon name="reset" /></button>
        </div>
      </header>

      <canvas #scopeCanvas role="img" [attr.aria-label]="state.copy.lab.scope"></canvas>

      <div class="controls">
        <div class="waves" role="group" [attr.aria-label]="state.copy.lab.wave">
          @for (mode of waveModes; track mode) {
            <button type="button" (click)="waveMode.set(mode)" [attr.aria-pressed]="waveMode() === mode">{{ state.copy.lab.waves[mode] }}</button>
          }
        </div>
        <label>{{ state.copy.lab.freq }}
          <input type="range" min="1" max="10" step="0.5" [value]="frequency()" (input)="onFrequencyInput($event)" />
        </label>
        <label>{{ state.copy.lab.depth }}
          <input type="range" min="1" max="7" step="1" [value]="harmonics()" (input)="onHarmonicsInput($event)" />
        </label>
        <div class="tints" role="group" [attr.aria-label]="state.copy.lab.phosphor">
          @for (tint of phosphorTints; track tint.id) {
            <button type="button" (click)="tintColor.set(tint.color)" [style.--tint]="tint.color" [attr.aria-label]="state.copy.lab.tints[tint.id]" [attr.aria-pressed]="tintColor() === tint.color"></button>
          }
        </div>
      </div>

      <div class="keys" role="group" [attr.aria-label]="state.copy.lab.keys">
        @for (k of synthKeys; track k.note) {
          <button type="button" [class.down]="lastNote() === k.note && state.audioEnergy() > 0.1" (pointerdown)="playKey(k)" (click)="onKeyClick($event, k)" [attr.aria-label]="state.copy.lab.keyNote + ' ' + k.note">
            <b>{{ k.note }}</b><kbd>{{ k.key }}</kbd>
          </button>
        }
      </div>
    </section>
  `,
  styles: `
    :host { display: block; min-height: 100%; }
    section { display: flex; flex-direction: column; gap: clamp(0.75rem, 2.2cqh, 1.25rem); height: 100cqh; min-height: 480px; padding-bottom: clamp(1.25rem, 4cqw, 2.75rem); }
    header { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0.25rem 1.25rem; }
    h1 { font-size: clamp(2.25rem, 6cqw, 4rem); font-stretch: 115%; }
    header p { flex: 1; }
    .tools { display: flex; gap: 0.25rem; }
    .tool { display: grid; place-items: center; width: 44px; height: 44px; border-radius: var(--radius-control); }
    .tool:hover { background: #332b25; }
    .tool:active { background: #463b32; }

    canvas { flex: 1; width: 100%; min-height: 110px; }

    .controls { display: flex; flex-wrap: wrap; align-items: end; gap: 0.75rem 2rem; font-size: 0.9375rem; }
    .waves { display: flex; }
    .waves button { min-height: 44px; padding: 0 0.875rem; border-bottom: 3px solid #40372f; color: var(--on-screen-soft); font-weight: 600; }
    .waves button:hover { color: var(--on-screen); }
    .waves button[aria-pressed="true"] { border-color: var(--ember); color: var(--on-screen); }
    label { flex: 1; min-width: 110px; font-weight: 600; }
    input { display: block; width: 100%; height: 26px; accent-color: var(--ember); cursor: pointer; }
    .tints { display: flex; }
    .tints button { display: grid; place-items: center; width: 40px; height: 44px; }
    .tints button::before { content: ""; width: 20px; height: 20px; border-radius: 50%; background: var(--tint); transition: scale 180ms var(--ease-dial); }
    .tints button:hover::before { scale: 1.15; }
    .tints button[aria-pressed="true"]::before { box-shadow: 0 0 0 3px var(--ink), 0 0 0 5px var(--bone); }

    .keys { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 4px; height: clamp(72px, 17cqh, 120px); touch-action: none; }
    .keys button { display: flex; align-items: flex-end; justify-content: space-between; padding: 0.6rem 0.7rem; border-radius: 0 0 6px 6px; background: var(--bone); color: var(--ink); touch-action: none; transition: background 90ms, transform 70ms; --focus: var(--ember); }
    .keys button:hover { background: #fff8ea; }
    .keys button:active, .keys .down { background: var(--ember); transform: translateY(3px); }
    kbd { font-family: inherit; font-weight: 600; color: #57493d; }
    .down kbd { color: inherit; }

    @container tube (max-width: 720px) {
      header p { order: 3; flex-basis: 100%; }
      .tools { margin-left: auto; }
      .waves { width: 100%; }
      .waves button { flex: 1; padding: 0; }
      .keys { gap: 3px; }
      .keys button { justify-content: center; padding: 0.5rem 0; font-size: 0.875rem; }
      kbd { display: none; }
    }
  `,
})
export class ChannelLab implements AfterViewInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  readonly state = inject(CrtState);
  private readonly sfx = inject(SoundFx);
  private readonly scopeCanvas = viewChild<ElementRef<HTMLCanvasElement>>('scopeCanvas');

  readonly waveModes: WaveMode[] = ['sine', 'lissajous', 'harmonic', 'scanwave'];

  readonly synthKeys: SynthKey[] = [
    {note: 'C4', freq: 261.63, key: 'A'},
    {note: 'D4', freq: 293.66, key: 'S'},
    {note: 'E4', freq: 329.63, key: 'D'},
    {note: 'F4', freq: 349.23, key: 'F'},
    {note: 'G4', freq: 392.0, key: 'G'},
    {note: 'A4', freq: 440.0, key: 'H'},
    {note: 'B4', freq: 493.88, key: 'J'},
    {note: 'C5', freq: 523.25, key: 'K'},
  ];

  readonly phosphorTints = [
    {id: 'ember', color: '#ff5c1f'},
    {id: 'bone', color: '#ece3d2'},
    {id: 'green', color: '#7be08a'},
  ] as const;

  readonly waveMode = signal<WaveMode>('lissajous');
  readonly frequency = signal(3);
  readonly harmonics = signal(4);
  readonly tintColor = signal<string>('#ff5c1f');
  readonly paused = signal(false);
  readonly synthEnabled = signal(true);
  readonly lastNote = signal('C4');

  private rafId: number | null = null;
  private time = 0;

  readonly soundLabel = computed(() => this.state.copy.lab[this.synthEnabled() ? 'soundOff' : 'soundOn']);
  readonly pauseLabel = computed(() => this.state.copy.lab[this.paused() ? 'resume' : 'pause']);

  constructor() {
    effect(() => {
      this.waveMode();
      this.frequency();
      this.harmonics();
      this.tintColor();
      this.state.audioEnergy();
      const shouldAnimate = !this.paused() && !this.state.reducedMotion() && this.state.poweredOn();

      if (!isPlatformBrowser(this.platformId)) return;
      if (shouldAnimate) {
        this.startLoop();
      } else {
        this.stopLoop();
        this.draw(this.time);
      }
    });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.draw(this.time);
    if (!this.paused() && !this.state.reducedMotion()) {
      this.startLoop();
    }
  }

  playKey(k: SynthKey): void {
    this.lastNote.set(k.note);
    const mappedFreq = Math.min(9.5, Math.max(1.5, Math.round(((k.freq - 240) / 36) * 2) / 2 + 1.5));
    this.frequency.set(mappedFreq);
    this.state.pulseAudio(0.95, 420);
    if (this.synthEnabled()) {
      this.sfx.playSynthNote(k.freq, this.waveMode(), 460);
    }
  }

  /** Pointer presses already played on pointerdown; this covers Enter, Space and screen readers. */
  onKeyClick(event: MouseEvent, k: SynthKey): void {
    if (event.detail === 0) this.playKey(k);
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || !this.state.poweredOn() || this.state.helpOpen()) return;
    const match = this.synthKeys.find((k) => k.key === event.key.toUpperCase());
    if (match) this.playKey(match);
  }

  toggleSynthAudio(): void {
    this.synthEnabled.update((v) => !v);
    if (!this.synthEnabled()) {
      this.sfx.stopSynth();
    }
  }

  onFrequencyInput(event: Event): void {
    this.frequency.set(Number((event.target as HTMLInputElement).value));
  }

  onHarmonicsInput(event: Event): void {
    this.harmonics.set(Number((event.target as HTMLInputElement).value));
  }

  togglePause(): void {
    this.paused.update((p) => !p);
  }

  resetDefaults(): void {
    this.waveMode.set('lissajous');
    this.frequency.set(3);
    this.harmonics.set(4);
    this.tintColor.set('#ff5c1f');
    this.paused.set(false);
    this.lastNote.set('C4');
  }

  private startLoop(): void {
    if (this.rafId !== null) return;
    const step = () => {
      this.time += 0.025;
      this.draw(this.time);
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private draw(t: number): void {
    const canvas = this.scopeCanvas()?.nativeElement;
    if (!canvas) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Reticle grid
    ctx.strokeStyle = '#332b25';
    ctx.lineWidth = 1;
    const cols = 10;
    const rows = 5;
    for (let i = 1; i < cols; i++) {
      const x = (width / cols) * i;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      const y = (height / rows) * j;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const color = this.tintColor();
    const freq = this.frequency();
    const harm = this.harmonics();
    const mode = this.waveMode();
    const kick = 1 + this.state.audioEnergy() * 0.24;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3 + this.state.audioEnergy() * 4;
    ctx.beginPath();

    if (mode === 'lissajous') {
      const cx = width / 2;
      const cy = height / 2;
      const rx = width * 0.34 * Math.min(1.1, kick);
      const ry = height * 0.36 * Math.min(1.12, kick);
      const a = Math.max(1, Math.round(freq));
      const b = Math.max(1, harm);
      for (let i = 0; i <= 480; i++) {
        const theta = (i / 480) * Math.PI * 2;
        const x = cx + Math.sin(a * theta + t) * rx;
        const y = cy + Math.sin(b * theta) * ry;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    } else if (mode === 'sine') {
      for (let x = 0; x <= width; x += 2) {
        const norm = x / width;
        const y = height / 2 + Math.sin(norm * Math.PI * 2 * freq + t * 2.2) * (height * (0.14 + harm * 0.03)) * kick;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    } else if (mode === 'harmonic') {
      for (let x = 0; x <= width; x += 2) {
        const norm = x / width;
        let sum = 0;
        for (let k = 1; k <= harm; k++) {
          sum += Math.sin(norm * Math.PI * 2 * freq * k + t * (1 + k * 0.35)) / k;
        }
        const y = height / 2 + sum * (height * 0.22) * kick;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    } else {
      const lines = Math.min(7, harm + 2);
      for (let l = 0; l < lines; l++) {
        const rowY = ((l + 1) / (lines + 1)) * height;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 3) {
          const norm = x / width;
          const env = Math.sin(norm * Math.PI);
          const wave = Math.sin(norm * Math.PI * 2 * freq + t * 2 + l * 0.65) * 20 * env * kick;
          if (x === 0) ctx.moveTo(x, rowY + wave);
          else ctx.lineTo(x, rowY + wave);
        }
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    ctx.stroke();
    ctx.restore();
  }

  ngOnDestroy(): void {
    this.stopLoop();
    this.sfx.stopSynth();
  }
}
