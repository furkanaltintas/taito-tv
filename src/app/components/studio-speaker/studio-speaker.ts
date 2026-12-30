import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {CrtState} from '../../services/crt-state';

@Component({
  selector: 'app-studio-speaker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      aria-hidden="true"
      class="relative flex h-[272px] w-[142px] flex-col rounded-[10px] border border-[#3a281b] bg-[#2a1d14] p-[6px] shadow-[0_28px_55px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,220,185,0.16),inset_0_-2px_6px_rgba(0,0,0,0.75)]"
      style="background-image: linear-gradient(155deg, rgba(120,82,52,0.45) 0%, rgba(44,29,18,0.85) 45%, rgba(20,13,9,0.95) 100%), repeating-linear-gradient(90deg, rgba(255,215,175,0.03) 0px, rgba(255,215,175,0.03) 1px, transparent 1px, transparent 4px);"
    >
      <!-- Ambient TV phosphor side-bounce reflection facing inward toward the CRT -->
      <div
        class="pointer-events-none absolute top-3 bottom-3 w-[3px] opacity-60 blur-[1px] transition-colors duration-700"
        [class]="side() === 'left' ? '-right-[1px] rounded-r-full' : '-left-[1px] rounded-l-full'"
        [style.backgroundColor]="state.poweredOn() ? state.activeChannel().accent : 'transparent'"
      ></div>

      <!-- Recessed matte-charcoal studio monitor front baffle matching TV chassis -->
      <div
        class="chassis-grain relative flex flex-1 flex-col items-center justify-between rounded-[6px] border border-black/80 bg-[#14181e] px-2.5 py-3 shadow-[inset_0_3px_10px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.06)]"
      >
        <!-- Corner machined hex mounting screws -->
        <span class="absolute top-2 left-2 h-1.5 w-1.5 rounded-full border border-white/15 bg-[#2a313a] shadow-inner"></span>
        <span class="absolute top-2 right-2 h-1.5 w-1.5 rounded-full border border-white/15 bg-[#2a313a] shadow-inner"></span>
        <span class="absolute bottom-2 left-2 h-1.5 w-1.5 rounded-full border border-white/15 bg-[#2a313a] shadow-inner"></span>
        <span class="absolute right-2 bottom-2 h-1.5 w-1.5 rounded-full border border-white/15 bg-[#2a313a] shadow-inner"></span>

        <!-- Top micro nameplate & stateful audio LED -->
        <div class="flex w-full items-center justify-between px-2.5 pt-0.5">
          <span class="font-mono text-[7px] tracking-[0.18em] text-slate-400">TAITO · M2</span>
          <span
            class="h-1.5 w-1.5 rounded-full transition-colors duration-200"
            [style.backgroundColor]="(!state.muted() || state.audioEnergy() > 0) && state.poweredOn() ? state.activeChannel().accent : '#2a3038'"
            [style.boxShadow]="(!state.muted() || state.audioEnergy() > 0) && state.poweredOn() ? '0 0 6px ' + state.activeChannel().accent : 'none'"
          ></span>
        </div>

        <!-- Silk-dome Tweeter Assembly -->
        <div
          class="relative flex h-[54px] w-[54px] items-center justify-center rounded-full border border-white/10 bg-[#0d1014] shadow-[0_3px_8px_rgba(0,0,0,0.85),inset_0_2px_6px_rgba(0,0,0,0.95)]"
        >
          <!-- Outer brushed flange ring with 3 fasteners -->
          <span class="absolute top-1 left-1/2 h-[3px] w-[3px] -translate-x-1/2 rounded-full bg-[#3f4752]"></span>
          <span class="absolute bottom-1.5 left-2 h-[3px] w-[3px] rounded-full bg-[#3f4752]"></span>
          <span class="absolute right-2 bottom-1.5 h-[3px] w-[3px] rounded-full bg-[#3f4752]"></span>

          <!-- Recessed waveguide -->
          <div
            class="flex h-[36px] w-[36px] items-center justify-center rounded-full border border-black/90 shadow-[inset_0_4px_10px_rgba(0,0,0,0.95)]"
            style="background: radial-gradient(circle at 42% 35%, #2b323b 0%, #14181e 55%, #07090c 100%);"
          >
            <!-- Soft dome diaphragm -->
            <div
              class="h-[18px] w-[18px] rounded-full border border-white/10 shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              style="background: radial-gradient(circle at 35% 30%, #4f5966 0%, #1c2128 52%, #0a0d11 100%);"
            ></div>
          </div>
          <!-- Protective tweeter phase bar -->
          <div class="pointer-events-none absolute inset-x-3 top-1/2 h-[1.5px] -translate-y-1/2 rounded-full bg-white/12 shadow-[0_1px_2px_rgba(0,0,0,0.85)]"></div>
        </div>

        <!-- Main Ribbed Acoustic Woofer Cone -->
        <div
          class="relative flex h-[96px] w-[96px] items-center justify-center rounded-full border border-white/12 bg-gradient-to-b from-[#232931] via-[#15191f] to-[#0b0e12] p-[5px] shadow-[0_6px_14px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.1)]"
        >
          <!-- Mounting frame screws -->
          <span class="absolute top-1 left-1/2 h-[3.5px] w-[3.5px] -translate-x-1/2 rounded-full bg-[#4b5563]"></span>
          <span class="absolute bottom-1 left-1/2 h-[3.5px] w-[3.5px] -translate-x-1/2 rounded-full bg-[#4b5563]"></span>
          <span class="absolute top-1/2 left-1 h-[3.5px] w-[3.5px] -translate-y-1/2 rounded-full bg-[#4b5563]"></span>
          <span class="absolute top-1/2 right-1 h-[3.5px] w-[3.5px] -translate-y-1/2 rounded-full bg-[#4b5563]"></span>

          <!-- Rubber roll surround -->
          <div
            class="flex h-full w-full items-center justify-center rounded-full border border-black/95 p-[7px] shadow-[inset_0_4px_10px_rgba(0,0,0,0.98)]"
            style="background: radial-gradient(circle at 38% 28%, #343b45 0%, #101318 42%, #07090c 72%, #1b2027 100%);"
          >
            <!-- Textured Kevlar / pressed-paper cone with audio-reactive subtle excursion -->
            <div
              class="flex h-full w-full items-center justify-center rounded-full border border-white/[0.06] shadow-[inset_0_8px_18px_rgba(0,0,0,0.92)] transition-transform duration-100 ease-out"
              [style.transform]="wooferScale()"
              style="background: repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, rgba(0,0,0,0.18) 2px, rgba(0,0,0,0.18) 4px), radial-gradient(circle at 38% 32%, #3a424c 0%, #1b2026 52%, #0b0e12 100%);"
            >
              <!-- Center convex dust cap -->
              <div
                class="h-[26px] w-[26px] rounded-full border border-black/80 shadow-[0_3px_8px_rgba(0,0,0,0.95),inset_0_1px_1px_rgba(255,255,255,0.14)]"
                style="background: radial-gradient(circle at 34% 28%, #5b6573 0%, #1f252c 44%, #090b0f 100%);"
              ></div>
            </div>
          </div>
        </div>

        <!-- Bottom Recessed Bass-Reflex Slot -->
        <div
          class="flex h-[16px] w-[72px] items-center justify-center rounded-[3px] border border-white/[0.07] bg-[#040608] shadow-[inset_0_4px_9px_rgba(0,0,0,0.98)]"
        >
          <span class="h-[2px] w-10 rounded-full bg-white/[0.03]"></span>
        </div>

        <!-- Subtle fine acoustic lower trim -->
        <div class="flex w-full items-center justify-center gap-1 opacity-40">
          <span class="h-[1px] w-8 bg-white/15"></span>
          <span class="h-[1px] w-1 bg-white/25"></span>
          <span class="h-[1px] w-8 bg-white/15"></span>
        </div>
      </div>

      <!-- Rubber isolation feet peeking under cabinet -->
      <div class="pointer-events-none absolute -bottom-[4px] left-3 h-[4px] w-5 rounded-b-sm bg-[#090b0e] shadow-md"></div>
      <div class="pointer-events-none absolute right-3 -bottom-[4px] h-[4px] w-5 rounded-b-sm bg-[#090b0e] shadow-md"></div>
    </div>
  `,
})
export class StudioSpeaker {
  readonly state = inject(CrtState);
  readonly side = input<'left' | 'right'>('right');

  readonly wooferScale = computed(() => {
    if (this.state.reducedMotion() || !this.state.poweredOn()) {
      return 'scale(1)';
    }
    const scale = 1 + this.state.audioEnergy() * 0.065;
    return `scale(${scale.toFixed(3)})`;
  });
}
