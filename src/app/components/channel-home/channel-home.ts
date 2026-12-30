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
  viewChild,
} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {CHANNELS, CASE_STUDIES} from '../../data/studio-data';
import {CrtState} from '../../services/crt-state';

@Component({
  selector: 'app-channel-home',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-label="Home channel"
      class="relative flex h-full min-h-full flex-col justify-between overflow-hidden bg-[#0a0f14] p-5 sm:px-7 sm:py-6 lg:px-8 lg:py-6"
    >
      <!-- Ambient showcase background photograph with subtle Ken Burns motion -->
      <img
        src="/images/work-kinetik.jpg"
        alt=""
        aria-hidden="true"
        referrerpolicy="no-referrer"
        class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        [class.ambient-media-motion]="state.ambientLoop() && !state.reducedMotion()"
      />

      <!-- Live 60fps procedural broadcast signal wave canvas -->
      <canvas
        #reelCanvas
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 h-full w-full opacity-70"
      ></canvas>

      <!-- Measured dark contrast scrim ensuring WCAG AA readability -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080c11]/95 via-[#0a1016]/72 to-[#090d12]/80"
      ></div>

      <!-- In-screen top metadata row (zero pills) -->
      <div class="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3 font-mono text-xs text-slate-300">
        <span class="tabular-nums text-slate-200">{{ state.copy().home.kicker }}</span>
        <nav aria-label="Quick channel jump" class="hidden items-center gap-4 sm:flex">
          @for (ch of navChannels; track ch.id) {
            <button
              type="button"
              (click)="state.selectChannel(ch.id)"
              class="transition-colors hover:text-white whitespace-nowrap shrink-0"
              [style.color]="state.activeChannelId() === ch.id ? ch.accent : ''"
            >
              {{ ch.number }} {{ state.copy().nav[ch.id] }}
            </button>
          }
        </nav>
      </div>

      <!-- Main Hero Focal Block -->
      <div class="relative z-10 my-auto py-4 sm:py-5">
        <p class="font-mono text-[11px] tracking-wide text-[#ff9f73]">
          {{ state.copy().home.eyebrow }}
        </p>

        <h1 class="text-balance mt-2 max-w-2xl font-display text-[clamp(1.85rem,min(4.6vw,6.2vh),3.9rem)] font-extrabold leading-[0.98] tracking-[-0.03em] text-[#f3f6f8]">
          {{ state.copy().home.headline }}
        </h1>

        <p class="mt-3.5 max-w-[54ch] text-sm leading-relaxed text-slate-300 sm:text-[15px]">
          {{ state.copy().home.lead }}
        </p>

        <div class="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            (click)="state.selectChannel('work')"
            class="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#ff6b2b] px-4 py-2 text-sm font-semibold text-[#0b0e12] shadow-sm transition-transform duration-150 hover:bg-[#ff7f45] active:translate-y-[1px] whitespace-nowrap shrink-0"
          >
            <span>{{ state.copy().home.ctaWork }}</span>
            <mat-icon class="text-[18px]">arrow_forward</mat-icon>
          </button>

          <button
            type="button"
            (click)="state.selectChannel('lab')"
            class="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/18 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-100 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <mat-icon class="text-[18px]">graphic_eq</mat-icon>
            <span>{{ state.copy().home.ctaLab }}</span>
          </button>
        </div>
      </div>

      <!-- Bottom editorial index strip (zero pills, single horizontal hairline) -->
      <div class="relative z-10 grid grid-cols-1 gap-3 border-t border-white/10 pt-3.5 sm:grid-cols-3">
        @for (item of featuredStrip; track item.id) {
          <button
            type="button"
            (click)="openFeatured(item.id)"
            class="group flex flex-col items-start text-left transition-opacity hover:opacity-100"
          >
            <span class="font-mono text-[10px] tabular-nums text-slate-400">
              {{ item.index }} · {{ item.year }} · {{ item.category }}
            </span>
            <span class="mt-0.5 flex items-center gap-1.5 font-display text-sm font-bold text-slate-100 group-hover:text-[#ff8a55]">
              <span>{{ item.title }}</span>
              <mat-icon class="text-[15px] transition-transform duration-150 group-hover:translate-x-0.5">north_east</mat-icon>
            </span>
          </button>
        }
      </div>
    </section>
  `,
})
export class ChannelHome implements AfterViewInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  readonly state = inject(CrtState);
  private readonly reelCanvas = viewChild<ElementRef<HTMLCanvasElement>>('reelCanvas');

  readonly navChannels = CHANNELS.filter((ch) => ch.id !== 'home');
  readonly featuredStrip = CASE_STUDIES.slice(0, 3);

  private rafId: number | null = null;
  private phase = 0;

  constructor() {
    effect(() => {
      const active = this.state.ambientLoop() && !this.state.reducedMotion() && this.state.poweredOn();
      if (!isPlatformBrowser(this.platformId)) return;
      if (active) {
        this.startLoop();
      } else {
        this.stopLoop();
        this.drawFrame(0.6);
      }
    });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.drawFrame(0.6);
    if (this.state.ambientLoop() && !this.state.reducedMotion()) {
      this.startLoop();
    }
  }

  openFeatured(id: string): void {
    const project = CASE_STUDIES.find((c) => c.id === id);
    if (!project) return;
    this.state.selectChannel('work');
    setTimeout(() => {
      this.state.openProject(project);
    }, this.state.reducedMotion() ? 0 : 140);
  }

  private startLoop(): void {
    if (this.rafId !== null) return;
    const tick = () => {
      this.phase += 0.012;
      this.drawFrame(this.phase);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private drawFrame(t: number): void {
    const canvas = this.reelCanvas()?.nativeElement;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(320, Math.floor(rect.width));
    const height = Math.max(220, Math.floor(rect.height));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    // Subtle oscilloscope calibration grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = step; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Layered phosphor ribbon waves
    const ribbons = [
      {amp: height * 0.13, freq: 0.0065, speed: 1.0, offset: 0, color: 'rgba(255, 107, 43, 0.34)', width: 1.8},
      {amp: height * 0.09, freq: 0.009, speed: 1.45, offset: 1.8, color: 'rgba(245, 183, 49, 0.22)', width: 1.2},
      {amp: height * 0.16, freq: 0.0045, speed: 0.7, offset: 3.1, color: 'rgba(148, 197, 255, 0.14)', width: 1},
    ];

    for (const r of ribbons) {
      ctx.beginPath();
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width;
      const baseY = height * 0.56;
      for (let x = 0; x <= width; x += 6) {
        const y =
          baseY +
          Math.sin(x * r.freq + t * r.speed + r.offset) * r.amp +
          Math.cos(x * r.freq * 0.5 - t * 0.6) * (r.amp * 0.38);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  ngOnDestroy(): void {
    this.stopLoop();
  }
}
