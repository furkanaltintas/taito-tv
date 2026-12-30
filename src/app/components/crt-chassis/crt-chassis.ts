import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {CHANNELS, ChannelId} from '../../data/studio-data';
import {CrtState} from '../../services/crt-state';
import {CrtHelp} from '../crt-help/crt-help';
import {CrtOverlay} from '../crt-overlay/crt-overlay';
import {CrtTestCard} from '../crt-test-card/crt-test-card';
import {LedClock} from '../led-clock/led-clock';

@Component({
  selector: 'app-crt-chassis',
  imports: [MatIconModule, CrtOverlay, LedClock, CrtTestCard, CrtHelp],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex min-h-0 w-full flex-1 flex-col justify-center',
  },
  template: `
    <div class="relative mx-auto flex min-h-0 w-full max-w-[1160px] flex-1 flex-col justify-center">
      <!-- Signature resting curved dot-matrix LED digital clock on top right -->
      <div class="absolute -top-5 right-4 z-30 origin-right scale-90 rotate-[2.5deg] sm:-top-6 sm:right-12 sm:scale-95 md:right-20">
        <app-led-clock />
      </div>

      <!-- Backlight wall bounce driven by active channel phosphor hue -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -inset-4 -z-10 rounded-[32px] blur-3xl transition-colors duration-700"
        [style.background]="state.poweredOn() ? state.activeChannel().glow : 'rgba(10,14,20,0)'"
      ></div>

      <!-- Main TV cabinet housing -->
      <div
        class="chassis-grain relative flex min-h-0 flex-1 flex-col rounded-[22px] border border-white/12 bg-[#1a1f26] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)] sm:p-3.5 lg:max-h-[calc(100dvh-218px)] lg:flex-row lg:gap-3.5 lg:p-4"
      >
        <!-- Left/Center CRT Tube Recess & Screen Viewport -->
        <div class="relative flex min-h-0 flex-1 flex-col rounded-[16px] border border-black/80 bg-[#0d1015] p-2 shadow-[inset_0_6px_18px_rgba(0,0,0,0.92),inset_0_0_0_1px_rgba(255,255,255,0.04)] sm:p-2.5">
          <!-- Screen bezel glass aperture -->
          <div
            class="relative aspect-[16/11] min-h-0 w-full flex-1 overflow-hidden rounded-[16px] bg-[#06090d] shadow-[inset_0_0_32px_rgba(0,0,0,0.95)] sm:aspect-[16/10] lg:aspect-auto lg:h-full"
          >
            <!-- Powered-on inner content container with brightness & degauss transform -->
            <div
              class="relative h-full w-full overflow-hidden transition-[filter] duration-150"
              [style.filter]="screenFilter()"
              [class.crt-beam-off]="state.powerTransition() === 'off'"
              [class.crt-beam-on]="state.powerTransition() === 'on' || state.booting()"
              [class.crt-degauss-active]="state.degaussing()"
            >
              @if (state.poweredOn() || state.powerTransition() === 'off') {
                <div
                  class="relative z-10 h-full w-full overflow-y-auto crt-scroll"
                  [class.crt-channel-enter]="!state.switching() && !state.booting() && !state.testCardActive()"
                  [attr.data-channel]="state.activeChannelId()"
                >
                  @if (state.booting()) {
                    <app-crt-test-card [isBoot]="true" />
                  } @else if (state.testCardActive()) {
                    <app-crt-test-card [isBoot]="false" />
                  } @else {
                    <ng-content />
                  }
                </div>

                @if (state.helpOpen()) {
                  <app-crt-help />
                }

                <app-crt-overlay
                  [mode]="state.displayMode()"
                  [switching]="state.switching()"
                />
              } @else {
                <!-- Powered off phosphor standby screen -->
                <div class="flex h-full flex-col items-center justify-center gap-4 bg-[#070a0e] px-6 text-center">
                  <p class="font-mono text-xs tracking-wider text-slate-400">{{ state.copy().standby.label }}</p>
                  <p class="font-display text-xl font-bold text-slate-200">{{ state.copy().standby.title }}</p>
                  <button
                    type="button"
                    (click)="state.togglePower()"
                    class="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                  >
                    <mat-icon class="text-[18px]">power_settings_new</mat-icon>
                    <span>{{ state.copy().standby.powerOn }}</span>
                  </button>
                </div>
              }
            </div>
          </div>

          <!-- Bezel bottom maker plate -->
          <div class="mt-2 flex shrink-0 items-center justify-between px-2 font-mono text-[10px] text-slate-400">
            <span class="tracking-widest text-slate-300">TAITO · PVM-21</span>
            <span class="tabular-nums">
              {{ state.testCardActive() ? 'CH 00 · ' + state.copy().osd.testCard : 'CH ' + state.activeChannel().number + ' · ' + state.copy().subtitles[state.activeChannelId()] }}
            </span>
          </div>
        </div>

        <!-- Right Physical Control Panel (Desktop) -->
        <aside
          aria-label="Monitor hardware controls"
          class="hidden w-[154px] shrink-0 flex-col justify-between overflow-y-auto rounded-[12px] border border-black/70 bg-[#14181e] p-3 shadow-[inset_0_2px_10px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.05)] lg:flex"
        >
          <!-- Top: Power Button + Real Stateful LED -->
          <div class="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
            <button
              type="button"
              (click)="state.togglePower()"
              class="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-gradient-to-b from-[#2a313a] to-[#171b21] text-slate-200 shadow-[0_3px_8px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.12)] transition-transform active:translate-y-[1px] hover:border-white/25"
              [attr.aria-pressed]="state.poweredOn()"
              aria-label="Toggle monitor power"
              title="Power (P)"
            >
              <mat-icon class="text-[17px]" [style.color]="state.poweredOn() ? state.activeChannel().accent : '#64748b'">
                power_settings_new
              </mat-icon>
            </button>
            <div class="flex flex-col items-end">
              <span class="font-mono text-[10px] tracking-wider text-slate-400">Power</span>
              <span
                class="mt-0.5 flex items-center gap-1.5 font-mono text-[10px]"
                [style.color]="state.poweredOn() ? '#e2e8f0' : '#64748b'"
              >
                <span
                  class="h-2 w-2 rounded-full transition-colors duration-200"
                  [style.backgroundColor]="state.poweredOn() ? state.activeChannel().accent : '#334155'"
                  [style.boxShadow]="state.poweredOn() ? '0 0 8px ' + state.activeChannel().accent : 'none'"
                  aria-hidden="true"
                ></span>
                {{ state.poweredOn() ? 'On' : 'Off' }}
              </span>
            </div>
          </div>

          <!-- Rotary Dials -->
          <div class="flex flex-col items-center gap-2.5 py-2">
            <!-- Channel Rotary Dial -->
            <div class="flex w-full flex-col items-center">
              <button
                type="button"
                (click)="state.stepChannel(1)"
                class="group relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#0b0e12] bg-gradient-to-br from-[#343c47] via-[#1c2128] to-[#0f1318] shadow-[0_6px_14px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-transform hover:scale-[1.03] active:scale-[0.98]"
                aria-label="Step to next channel"
                title="Channel Dial (click or press 1-5)"
              >
                <span
                  class="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#1a1f26] transition-transform duration-300 ease-out"
                  [style.transform]="'rotate(' + state.activeChannel().dialAngle + 'deg)'"
                >
                  <span class="h-full w-1.5 rounded-full bg-gradient-to-b from-[#cfd6df] to-[#687382]"></span>
                  <span
                    class="absolute top-1 h-2 w-1 rounded-full"
                    [style.backgroundColor]="state.activeChannel().accent"
                  ></span>
                </span>
              </button>
              <div class="mt-1 flex w-full items-center justify-between px-1 font-mono text-[10px] text-slate-400">
                <span>Ch</span>
                <span class="tabular-nums text-slate-200">{{ state.activeChannel().number }} / 05</span>
              </div>
              <div class="mt-1 flex items-center gap-1">
                <button
                  type="button"
                  (click)="state.stepChannel(-1)"
                  class="flex h-6 w-7 items-center justify-center rounded border border-white/10 bg-white/[0.03] text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                  aria-label="Previous channel"
                >
                  <mat-icon class="text-[14px]">chevron_left</mat-icon>
                </button>
                <button
                  type="button"
                  (click)="state.stepChannel(1)"
                  class="flex h-6 w-7 items-center justify-center rounded border border-white/10 bg-white/[0.03] text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                  aria-label="Next channel"
                >
                  <mat-icon class="text-[14px]">chevron_right</mat-icon>
                </button>
              </div>
            </div>

            <!-- Display Mode Rotary Dial -->
            <div class="flex w-full flex-col items-center">
              <button
                type="button"
                (click)="state.cycleDisplayMode()"
                class="relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#0b0e12] bg-gradient-to-br from-[#2d3540] via-[#191e24] to-[#0f1318] shadow-[0_5px_12px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.16)] transition-transform hover:scale-[1.03] active:scale-[0.98]"
                aria-label="Cycle scanline display mode"
                title="Display Mode (Crisp, Classic, Broadcast)"
              >
                <span
                  class="relative flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#181d23] transition-transform duration-300 ease-out"
                  [style.transform]="'rotate(' + state.displayModeMeta().dialAngle + 'deg)'"
                >
                  <span class="absolute top-1 h-2 w-1 rounded-full bg-[#e2e8f0]"></span>
                </span>
              </button>
              <div class="mt-1 flex w-full items-center justify-between px-1 font-mono text-[10px] text-slate-400">
                <span>Tube</span>
                <span class="text-slate-200">{{ state.displayModeMeta().label }}</span>
              </div>
            </div>
          </div>

          <!-- Acoustic Speaker Louver Grille -->
          <div aria-hidden="true" class="my-1 flex flex-col gap-1 rounded-md border border-black/60 bg-[#0d1014] p-2">
            @for (slot of louvers; track slot) {
              <div class="h-[2.5px] w-full rounded-full bg-black shadow-[0_1px_0_rgba(255,255,255,0.06)]"></div>
            }
          </div>

          <!-- Bottom: Brightness Vertical Fader + Audio Mute -->
          <div class="mt-1.5 flex flex-col gap-2 border-t border-white/[0.06] pt-2.5">
            <div class="flex flex-col gap-1">
              <div class="flex items-center justify-between font-mono text-[10px] text-slate-400">
                <label for="brightness-fader">Lum</label>
                <span class="tabular-nums text-slate-200">{{ state.brightness() }}%</span>
              </div>
              <input
                id="brightness-fader"
                type="range"
                min="65"
                max="112"
                [value]="state.brightness()"
                (input)="onBrightnessInput($event)"
                class="hardware-fader w-full"
                aria-label="Screen brightness"
              />
            </div>

            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                (click)="state.toggleMute()"
                class="flex min-h-8 items-center justify-center gap-1 rounded border border-white/10 bg-white/[0.03] px-1.5 font-mono text-[10px] text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                [attr.aria-pressed]="!state.muted()"
                [attr.aria-label]="state.muted() ? 'Unmute dial sound effects' : 'Mute dial sound effects'"
              >
                <mat-icon class="text-[13px]">{{ state.muted() ? 'volume_off' : 'volume_up' }}</mat-icon>
                <span>{{ state.muted() ? 'Mute' : 'Sfx' }}</span>
              </button>
              <button
                type="button"
                (click)="state.triggerDegauss()"
                class="flex min-h-8 items-center justify-center gap-1 rounded border border-white/10 bg-white/[0.03] px-1.5 font-mono text-[10px] text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Degauss CRT screen"
              >
                <mat-icon class="text-[13px]">waves</mat-icon>
                <span>Degs</span>
              </button>
            </div>
          </div>
        </aside>

        <!-- Mobile/Tablet Compact Tactile Hardware Strip -->
        <div
          aria-label="Monitor channel controls"
          class="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-black/70 bg-[#14181e] p-2.5 lg:hidden"
        >
          <div class="flex items-center gap-1.5 overflow-x-auto">
            @for (ch of channels; track ch.id) {
              <button
                type="button"
                (click)="selectCh(ch.id)"
                class="min-h-11 rounded-lg px-3 font-mono text-xs transition-colors whitespace-nowrap shrink-0"
                [class]="state.activeChannelId() === ch.id
                  ? 'bg-white/15 text-white font-semibold'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'"
                [style.borderBottom]="state.activeChannelId() === ch.id ? '2px solid ' + ch.accent : '2px solid transparent'"
              >
                {{ ch.number }} · {{ ch.label }}
              </button>
            }
          </div>
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              (click)="state.cycleDisplayMode()"
              class="flex min-h-11 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 font-mono text-xs text-slate-200 whitespace-nowrap shrink-0"
              aria-label="Cycle scanline display mode"
            >
              <mat-icon class="text-[16px]">tune</mat-icon>
              <span>{{ state.displayModeMeta().label }}</span>
            </button>
            <button
              type="button"
              (click)="state.togglePower()"
              class="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-200 shrink-0"
              aria-label="Toggle monitor power"
            >
              <mat-icon class="text-[18px]" [style.color]="state.poweredOn() ? state.activeChannel().accent : '#64748b'">
                power_settings_new
              </mat-icon>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CrtChassis {
  readonly state = inject(CrtState);
  readonly channels = CHANNELS;
  readonly louvers = [1, 2, 3, 4, 5, 6];

  screenFilter(): string {
    return `brightness(${this.state.brightness() / 100})`;
  }

  onBrightnessInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.state.setBrightness(Number(input.value));
  }

  selectCh(id: ChannelId): void {
    this.state.selectChannel(id);
  }
}
