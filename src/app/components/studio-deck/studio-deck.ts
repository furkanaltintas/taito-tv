import {isPlatformBrowser} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {CrtState} from '../../services/crt-state';

@Component({
  selector: 'app-studio-deck',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      aria-label="Broadcast tape deck controls"
      class="relative z-20 mx-auto mt-1 w-full max-w-[1160px] shrink-0 px-2 sm:px-6"
    >
      <div
        class="chassis-grain relative flex flex-wrap items-center justify-between gap-3 rounded-b-[14px] rounded-t-[6px] border border-white/10 bg-[#14181e] px-5 py-2.5 shadow-[0_22px_48px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.07)]"
      >
        <!-- Left Power & Live Cassette Bay -->
        <div class="flex items-center gap-3.5">
          <button
            type="button"
            (click)="state.togglePower()"
            class="flex h-9 w-9 items-center justify-center rounded border border-white/12 bg-[#0d1014] text-slate-300 transition-colors hover:border-white/25 hover:text-white"
            [attr.aria-label]="state.poweredOn() ? 'Turn monitor off' : 'Turn monitor on'"
            [attr.aria-pressed]="state.poweredOn()"
          >
            <mat-icon class="text-[17px]" [style.color]="state.poweredOn() ? state.activeChannel().accent : '#64748b'">
              power_settings_new
            </mat-icon>
          </button>

          <!-- Illuminated smoked-acrylic cassette window with dual spinning reels -->
          <div
            aria-hidden="true"
            class="hidden h-9 w-48 items-center justify-between rounded border border-black/85 bg-[#090c10] px-3.5 shadow-[inset_0_2px_7px_rgba(0,0,0,0.92)] sm:flex md:w-56"
          >
            <span
              class="flex h-5 w-5 items-center justify-center rounded-full border border-white/20 bg-[#161b22]"
              [class.reel-spinning]="isDeckRunning()"
            >
              <span class="h-[2px] w-3 bg-slate-400/80"></span>
            </span>

            <span class="flex h-3 flex-1 mx-2.5 items-center overflow-hidden rounded-[2px] border border-white/[0.06] bg-[#12161c]">
              <span
                class="h-full w-1/2 opacity-40 transition-colors duration-500"
                [style.backgroundColor]="state.poweredOn() ? state.activeChannel().accent : '#334155'"
              ></span>
            </span>

            <span
              class="flex h-5 w-5 items-center justify-center rounded-full border border-white/20 bg-[#161b22]"
              [class.reel-spinning]="isDeckRunning()"
            >
              <span class="h-[2px] w-3 bg-slate-400/80"></span>
            </span>
          </div>

          <!-- Digital Tape Counter & Dual Stereo VU Bars -->
          <div aria-hidden="true" class="hidden items-center gap-3 rounded border border-black/75 bg-[#080b0f] px-3 py-1.5 shadow-[inset_0_2px_5px_rgba(0,0,0,0.9)] lg:flex">
            <span class="font-mono text-[11px] font-medium tracking-[0.14em] tabular-nums text-[#ffd166]">
              {{ formattedCounter() }}
            </span>

            <div class="flex flex-col gap-1">
              <div class="flex items-center gap-[2px]">
                <span class="mr-1 font-mono text-[8px] text-slate-500">L</span>
                @for (seg of vuSegments; track seg) {
                  <span
                    class="h-[4px] w-[7px] rounded-[1px] transition-colors duration-100"
                    [style.backgroundColor]="vuColor(seg, vuLeft())"
                    [style.opacity]="isDeckRunning() && seg <= vuLeft() ? '1' : '0.2'"
                  ></span>
                }
              </div>
              <div class="flex items-center gap-[2px]">
                <span class="mr-1 font-mono text-[8px] text-slate-500">R</span>
                @for (seg of vuSegments; track seg) {
                  <span
                    class="h-[4px] w-[7px] rounded-[1px] transition-colors duration-100"
                    [style.backgroundColor]="vuColor(seg, vuRight())"
                    [style.opacity]="isDeckRunning() && seg <= vuRight() ? '1' : '0.2'"
                  ></span>
                }
              </div>
            </div>
          </div>
        </div>

        <!-- Functional Deck Buttons -->
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            (click)="state.toggleAmbientLoop()"
            class="inline-flex min-h-9 items-center gap-1.5 rounded border border-white/12 bg-[#0d1014] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 transition-colors hover:border-white/25 hover:bg-white/[0.06] whitespace-nowrap shrink-0"
            [attr.aria-pressed]="state.ambientLoop()"
          >
            <mat-icon class="text-[15px]">{{ state.ambientLoop() ? 'pause' : 'play_arrow' }}</mat-icon>
            <span>{{ state.ambientLoop() ? state.copy().deck.motionOn : state.copy().deck.motionPaused }}</span>
          </button>

          <button
            type="button"
            (click)="state.triggerDegauss()"
            class="inline-flex min-h-9 items-center gap-1.5 rounded border border-white/12 bg-[#0d1014] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 transition-colors hover:border-white/25 hover:bg-white/[0.06] whitespace-nowrap shrink-0"
          >
            <mat-icon class="text-[15px]">waves</mat-icon>
            <span>{{ state.copy().deck.degauss }}</span>
          </button>

          <button
            type="button"
            (click)="state.toggleMute()"
            class="inline-flex min-h-9 items-center gap-1.5 rounded border border-white/12 bg-[#0d1014] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 transition-colors hover:border-white/25 hover:bg-white/[0.06] whitespace-nowrap shrink-0"
            [attr.aria-pressed]="!state.muted()"
          >
            <mat-icon class="text-[15px]">{{ state.muted() ? 'volume_off' : 'volume_up' }}</mat-icon>
            <span>{{ state.muted() ? state.copy().deck.audioOff : state.copy().deck.audioOn }}</span>
          </button>

          <button
            type="button"
            (click)="state.toggleLighting()"
            class="inline-flex min-h-9 items-center gap-1.5 rounded border border-white/12 bg-[#0d1014] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 transition-colors hover:border-white/25 hover:bg-white/[0.06] whitespace-nowrap shrink-0"
            [attr.aria-pressed]="state.lightingMode() === 'studio'"
            title="Lighting (L)"
          >
            <mat-icon class="text-[15px]" [style.color]="state.lightingMode() === 'studio' ? '#ffd166' : ''">
              {{ state.lightingMode() === 'studio' ? 'light_mode' : 'dark_mode' }}
            </mat-icon>
            <span>{{ state.lightingMode() === 'studio' ? state.copy().deck.lampStudio : state.copy().deck.lampNight }}</span>
          </button>

          <button
            type="button"
            (click)="state.toggleLang()"
            class="inline-flex min-h-9 items-center gap-1 rounded border border-white/12 bg-[#0d1014] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-slate-100 transition-colors hover:border-white/25 hover:bg-white/[0.06] whitespace-nowrap shrink-0"
            aria-label="Toggle language between English and Turkish"
          >
            <span>{{ state.lang() === 'en' ? 'EN / TR' : 'TR / EN' }}</span>
          </button>

          <button
            type="button"
            (click)="state.toggleHelp()"
            class="inline-flex h-9 w-9 items-center justify-center rounded border border-white/12 bg-[#0d1014] font-mono text-xs font-semibold text-slate-200 transition-colors hover:border-white/25 hover:bg-white/[0.06] shrink-0"
            [attr.aria-label]="state.copy().deck.help"
            title="Keyboard Guide (?)"
          >
            ?
          </button>
        </div>
      </div>

      <!-- Deck rubber isolation feet sitting on the desk surface -->
      <div aria-hidden="true" class="flex justify-between px-10">
        <span class="h-[4px] w-14 rounded-b-sm bg-[#07090c] shadow-[0_3px_6px_rgba(0,0,0,0.9)]"></span>
        <span class="h-[4px] w-14 rounded-b-sm bg-[#07090c] shadow-[0_3px_6px_rgba(0,0,0,0.9)]"></span>
      </div>
    </div>
  `,
})
export class StudioDeck implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  readonly state = inject(CrtState);

  readonly vuSegments = [1, 2, 3, 4, 5, 6, 7, 8];
  readonly vuLeft = signal(5);
  readonly vuRight = signal(4);
  readonly tapeSeconds = signal(42);

  readonly isDeckRunning = computed(
    () => this.state.poweredOn() && this.state.ambientLoop() && !this.state.reducedMotion(),
  );

  readonly formattedCounter = computed(() => {
    const total = this.tapeSeconds();
    const m = Math.floor(total / 60).toString().padStart(2, '0');
    const s = (total % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  });

  private vuInterval: ReturnType<typeof setInterval> | null = null;
  private counterInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.vuInterval = setInterval(() => {
        if (!this.isDeckRunning()) return;
        const base = this.state.muted() ? 4 : 6;
        this.vuLeft.set(Math.max(1, Math.min(8, Math.floor(Math.random() * base) + 2)));
        this.vuRight.set(Math.max(1, Math.min(8, Math.floor(Math.random() * base) + 2)));
      }, 220);

      this.counterInterval = setInterval(() => {
        if (!this.isDeckRunning()) return;
        this.tapeSeconds.update((s) => (s + 1) % 3600);
      }, 1000);
    }
  }

  vuColor(seg: number, level: number): string {
    if (!this.isDeckRunning() || seg > level) {
      return '#1f2630';
    }
    if (seg >= 7) {
      return '#ff5a36';
    }
    if (seg >= 5) {
      return '#ffd166';
    }
    return '#3fd09d';
  }

  ngOnDestroy(): void {
    if (this.vuInterval) clearInterval(this.vuInterval);
    if (this.counterInterval) clearInterval(this.counterInterval);
  }
}
