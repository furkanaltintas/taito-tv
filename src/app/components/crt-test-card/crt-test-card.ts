import {ChangeDetectionStrategy, Component, inject, input} from '@angular/core';
import {CrtState} from '../../services/crt-state';

@Component({
  selector: 'app-crt-test-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="relative flex h-full w-full flex-col overflow-hidden bg-[#0a0c10] text-white"
      [class.cursor-pointer]="isBoot()"
      (click)="handleClick()"
      (keydown.enter)="handleClick()"
      (keydown.space)="handleClick()"
      [attr.tabindex]="isBoot() ? 0 : null"
      [attr.role]="isBoot() ? 'button' : 'status'"
      aria-live="polite"
    >
      <!-- Upper SMPTE Broadcast Color Bars -->
      <div class="grid flex-1 grid-cols-7">
        <div class="bg-[#cfd4da]"></div>
        <div class="bg-[#d6c229]"></div>
        <div class="bg-[#29b8c7]"></div>
        <div class="bg-[#2fa85e]"></div>
        <div class="bg-[#b23fa4]"></div>
        <div class="bg-[#c9382e]"></div>
        <div class="bg-[#224eb8]"></div>
      </div>

      <!-- Lower calibration dark band -->
      <div class="grid h-[18%] grid-cols-7">
        <div class="bg-[#183882]"></div>
        <div class="bg-[#111317]"></div>
        <div class="bg-[#7d2a73]"></div>
        <div class="bg-[#111317]"></div>
        <div class="bg-[#1a7882]"></div>
        <div class="bg-[#111317]"></div>
        <div class="bg-[#cfd4da]"></div>
      </div>

      <!-- Center circular broadcast reticle & TAITO calibration lock badge -->
      <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/20">
        <div class="relative flex h-44 w-44 flex-col items-center justify-center rounded-full border-2 border-white/85 bg-[#0a0d12]/88 p-4 text-center shadow-[0_0_40px_rgba(0,0,0,0.9)] backdrop-blur-[2px] sm:h-52 sm:w-52">
          <!-- Crosshair hairlines -->
          <span class="absolute top-0 bottom-0 left-1/2 w-[1px] -translate-x-1/2 bg-white/15"></span>
          <span class="absolute right-0 left-0 top-1/2 h-[1px] -translate-y-1/2 bg-white/15"></span>

          <p class="relative font-mono text-[10px] tracking-[0.22em] text-[#ffd166]">
            {{ isBoot() ? state.copy().testCard.bootLabel : 'CH 00' }}
          </p>
          <p class="relative mt-1 font-display text-3xl font-extrabold tracking-[-0.04em] text-white sm:text-4xl">
            TAITO
          </p>
          <p class="relative mt-1.5 font-mono text-[10px] tracking-[0.16em] text-slate-300">
            {{ state.copy().testCard.calibrationLabel }}
          </p>
          @if (!isBoot()) {
            <p class="relative mt-2.5 font-mono text-[9px] text-slate-400">
              {{ state.copy().testCard.exitHint }}
            </p>
          }
        </div>
      </div>
    </div>
  `,
})
export class CrtTestCard {
  readonly state = inject(CrtState);
  readonly isBoot = input<boolean>(false);

  handleClick(): void {
    if (this.isBoot()) {
      this.state.finishBoot();
    }
  }
}
