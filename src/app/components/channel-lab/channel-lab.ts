import {isPlatformBrowser} from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  PLATFORM_ID,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {CrtState} from '../../services/crt-state';
import {SoundFx} from '../../services/sound-fx';

type WaveMode = 'sine' | 'lissajous' | 'harmonic' | 'scanwave';

interface SynthKey {
  note: string;
  freq: number;
}

@Component({
  selector: 'app-channel-lab',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-label="Interactive signal lab channel"
      class="flex h-full min-h-full flex-col justify-between gap-3 bg-[#081018] p-4 sm:p-5"
    >
      <div class="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-2.5">
        <div>
          <p class="font-mono text-[11px] text-[#38bdf8]">{{ state.copy().lab.kicker }}</p>
          <h2 class="mt-0.5 font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">
            {{ state.copy().lab.title }}
          </h2>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            (click)="toggleSynthAudio()"
            class="inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
            [class]="synthEnabled()
              ? 'border-[#38bdf8] bg-[#38bdf8]/15 text-white'
              : 'border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10'"
            [attr.aria-pressed]="synthEnabled()"
          >
            <mat-icon class="text-[15px]">{{ synthEnabled() ? 'volume_up' : 'volume_off' }}</mat-icon>
            <span>{{ synthEnabled() ? state.copy().lab.synthOn : state.copy().lab.synthOff }}</span>
          </button>
          <button
            type="button"
            (click)="togglePause()"
            class="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-100 hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <mat-icon class="text-[15px]">{{ paused() ? 'play_arrow' : 'pause' }}</mat-icon>
            <span>{{ paused() ? state.copy().lab.resume : state.copy().lab.freeze }}</span>
          </button>
          <button
            type="button"
            (click)="resetDefaults()"
            class="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white whitespace-nowrap shrink-0"
          >
            <mat-icon class="text-[15px]">restart_alt</mat-icon>
            <span>{{ state.copy().lab.reset }}</span>
          </button>
        </div>
      </div>

      <!-- Live Oscilloscope Screen -->
      <div class="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-white/12 bg-[#04090e] shadow-[inset_0_0_28px_rgba(0,0,0,0.9)]">
        <canvas
          #scopeCanvas
          class="block min-h-[120px] w-full flex-1"
          role="img"
          aria-label="Interactive phosphor oscilloscope waveform display"
        ></canvas>

        <div class="flex items-center justify-between border-t border-white/[0.08] px-3.5 py-1.5 font-mono text-[10px] tabular-nums text-slate-400">
          <span>{{ state.copy().lab.wave }} · {{ activeModeLabel() }}</span>
          <span>{{ lastNote() }} · {{ frequency() }} Hz · {{ harmonics() }}</span>
        </div>
      </div>

      <!-- Playable 8-Key Analog Synthesizer Keyboard -->
      <div class="flex flex-col gap-1.5 rounded-xl border border-white/10 bg-[#0b131c] p-2.5">
        <div class="flex items-center justify-between font-mono text-[10px] text-slate-400">
          <span>{{ state.copy().lab.synth }}</span>
          <span>{{ state.copy().lab.synthHint }}</span>
        </div>
        <div class="grid grid-cols-8 gap-1.5">
          @for (k of synthKeys; track k.note) {
            <button
              type="button"
              (click)="playKey(k)"
              class="flex h-9 items-end justify-center rounded border pb-1 font-mono text-[10px] font-medium transition-all duration-100 active:translate-y-[1px]"
              [class]="lastNote() === k.note && state.audioEnergy() > 0.1
                ? 'border-[#38bdf8] bg-[#38bdf8]/25 text-white'
                : 'border-white/12 bg-[#121c27] text-slate-300 hover:border-white/25 hover:bg-[#1a2837] hover:text-white'"
              [attr.aria-label]="'Play note ' + k.note"
            >
              {{ k.note }}
            </button>
          }
        </div>
      </div>

      <!-- Tactile Lab Controls -->
      <div class="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0d1620] p-3 sm:grid-cols-12 sm:items-end">
        <div class="sm:col-span-5">
          <p class="mb-1.5 font-mono text-[10px] text-slate-400">{{ state.copy().lab.wave }}</p>
          <div class="grid grid-cols-4 gap-1">
            @for (w of waveModes; track w.id) {
              <button
                type="button"
                (click)="waveMode.set(w.id)"
                class="min-h-8 rounded-md border px-2 text-[11px] font-medium transition-colors whitespace-nowrap"
                [class]="waveMode() === w.id
                  ? 'border-[#38bdf8] bg-[#38bdf8]/15 text-white'
                  : 'border-white/10 bg-white/[0.02] text-slate-300 hover:bg-white/[0.07]'"
                [attr.aria-pressed]="waveMode() === w.id"
              >
                {{ w.label }}
              </button>
            }
          </div>
        </div>

        <div class="sm:col-span-3">
          <div class="mb-1.5 flex items-center justify-between font-mono text-[10px]">
            <label for="lab-freq" class="text-slate-400">{{ state.copy().lab.freq }}</label>
            <span class="tabular-nums text-slate-200">{{ frequency() }} Hz</span>
          </div>
          <input
            id="lab-freq"
            type="range"
            min="1"
            max="10"
            step="0.5"
            [value]="frequency()"
            (input)="onFrequencyInput($event)"
            class="hardware-fader w-full"
          />
        </div>

        <div class="sm:col-span-2">
          <div class="mb-1.5 flex items-center justify-between font-mono text-[10px]">
            <label for="lab-harm" class="text-slate-400">{{ state.copy().lab.depth }}</label>
            <span class="tabular-nums text-slate-200">{{ harmonics() }}</span>
          </div>
          <input
            id="lab-harm"
            type="range"
            min="1"
            max="7"
            step="1"
            [value]="harmonics()"
            (input)="onHarmonicsInput($event)"
            class="hardware-fader w-full"
          />
        </div>

        <div class="sm:col-span-2">
          <p class="mb-1.5 font-mono text-[10px] text-slate-400">{{ state.copy().lab.phosphor }}</p>
          <div class="flex items-center gap-2">
            @for (tint of phosphorTints; track tint.color) {
              <button
                type="button"
                (click)="tintColor.set(tint.color)"
                class="h-7 w-7 rounded-full border-2 transition-transform hover:scale-110"
                [style.backgroundColor]="tint.color"
                [style.borderColor]="tintColor() === tint.color ? '#ffffff' : 'rgba(255,255,255,0.18)'"
                [attr.aria-label]="'Phosphor tint ' + tint.name"
                [attr.aria-pressed]="tintColor() === tint.color"
              ></button>
            }
          </div>
        </div>
      </div>
    </section>
  `,
})
export class ChannelLab implements AfterViewInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  readonly state = inject(CrtState);
  private readonly sfx = inject(SoundFx);
  private readonly scopeCanvas = viewChild<ElementRef<HTMLCanvasElement>>('scopeCanvas');

  readonly waveModes: {id: WaveMode; label: string}[] = [
    {id: 'sine', label: 'Sine'},
    {id: 'lissajous', label: 'Liss'},
    {id: 'harmonic', label: 'Harm'},
    {id: 'scanwave', label: 'Scan'},
  ];

  readonly synthKeys: SynthKey[] = [
    {note: 'C4', freq: 261.63},
    {note: 'D4', freq: 293.66},
    {note: 'E4', freq: 329.63},
    {note: 'F4', freq: 349.23},
    {note: 'G4', freq: 392.0},
    {note: 'A4', freq: 440.0},
    {note: 'B4', freq: 493.88},
    {note: 'C5', freq: 523.25},
  ];

  readonly phosphorTints = [
    {name: 'Cyan', color: '#38bdf8'},
    {name: 'Amber', color: '#ff8a3d'},
    {name: 'Mint', color: '#3fd09d'},
  ];

  readonly waveMode = signal<WaveMode>('lissajous');
  readonly frequency = signal(3);
  readonly harmonics = signal(4);
  readonly tintColor = signal('#38bdf8');
  readonly paused = signal(false);
  readonly synthEnabled = signal(true);
  readonly lastNote = signal('C4');

  private rafId: number | null = null;
  private time = 0;

  activeModeLabel(): string {
    return this.waveModes.find((m) => m.id === this.waveMode())?.label ?? 'Liss';
  }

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
    this.tintColor.set('#38bdf8');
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
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(280, Math.floor(rect.width));
    const height = Math.max(120, Math.floor(rect.height));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#04090e';
    ctx.fillRect(0, 0, width, height);

    // Reticle grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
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
    ctx.shadowColor = color;
    ctx.shadowBlur = 10 + this.state.audioEnergy() * 14;
    ctx.lineWidth = 2 + this.state.audioEnergy() * 0.8;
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
