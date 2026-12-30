import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {CAPABILITIES, CLIENT_ROSTER, RECOGNITION} from '../../data/studio-data';
import {CrtState} from '../../services/crt-state';

@Component({
  selector: 'app-channel-about',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-label="About studio channel"
      class="flex min-h-full flex-col gap-7 bg-[#0a1112] p-6 sm:p-8"
    >
      <div class="border-b border-white/10 pb-5">
        <p class="font-mono text-xs text-[#3fd09d]">{{ state.copy().about.kicker }}</p>
        <h2 class="text-balance mt-1.5 max-w-2xl font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
          {{ state.copy().about.headline }}
        </h2>
      </div>

      <!-- Two-column studio overview -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div class="space-y-4 text-sm leading-relaxed text-slate-300 lg:col-span-7">
          <p>{{ state.copy().about.p1 }}</p>
          <p>{{ state.copy().about.p2 }}</p>

          <div class="grid grid-cols-3 gap-4 border-t border-white/10 pt-5">
            <div>
              <p class="font-display text-2xl font-extrabold tabular-nums text-white">10+</p>
              <p class="mt-0.5 font-mono text-[11px] text-slate-400">{{ state.copy().about.years }}</p>
            </div>
            <div>
              <p class="font-display text-2xl font-extrabold tabular-nums text-white">38</p>
              <p class="mt-0.5 font-mono text-[11px] text-slate-400">{{ state.copy().about.shipped }}</p>
            </div>
            <div>
              <p class="font-display text-2xl font-extrabold tabular-nums text-white">2</p>
              <p class="mt-0.5 font-mono text-[11px] text-slate-400">{{ state.copy().about.cities }}</p>
            </div>
          </div>
        </div>

        <div class="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#10191a] p-5 lg:col-span-5">
          <div>
            <h3 class="font-display text-sm font-bold text-white">{{ state.copy().about.collaborators }}</h3>
            <ul class="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-300">
              @for (client of clients; track client) {
                <li>{{ client }}</li>
              }
            </ul>
          </div>
          <div class="border-t border-white/10 pt-4">
            <p class="font-mono text-[11px] text-slate-400">{{ state.copy().about.availability }}</p>
            <p class="mt-1 text-sm font-medium text-[#3fd09d]">{{ state.copy().about.availabilityNote }}</p>
            <button
              type="button"
              (click)="state.selectChannel('contact')"
              class="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#3fd09d] px-4 py-2 text-xs font-semibold text-[#07110e] transition-colors hover:bg-[#5ce0b0] whitespace-nowrap shrink-0"
            >
              <span>{{ state.copy().about.discuss }}</span>
              <mat-icon class="text-[16px]">arrow_forward</mat-icon>
            </button>
          </div>
        </div>
      </div>

      <!-- Capabilities broadcast ledger -->
      <div>
        <h3 class="font-display text-base font-bold text-white">{{ state.copy().about.capabilities }}</h3>
        <div class="mt-3 divide-y divide-white/[0.08] border-y border-white/10">
          @for (cap of capabilities; track cap.code) {
            <div class="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12 sm:items-baseline sm:gap-4">
              <span class="font-mono text-xs tabular-nums text-[#3fd09d] sm:col-span-1">{{ cap.code }}</span>
              <span class="font-display text-sm font-bold text-slate-100 sm:col-span-3">{{ cap.discipline }}</span>
              <span class="text-xs text-slate-300 sm:col-span-5">{{ cap.focus }}</span>
              <span class="font-mono text-[11px] text-slate-400 sm:col-span-3 sm:text-right">{{ cap.tools }}</span>
            </div>
          }
        </div>
      </div>

      <!-- Recognition table -->
      <div>
        <h3 class="font-display text-base font-bold text-white">{{ state.copy().about.recognition }}</h3>
        <div class="mt-3 divide-y divide-white/[0.08] border-y border-white/10">
          @for (item of recognition; track item.project) {
            <div class="grid grid-cols-2 gap-2 py-2.5 text-xs sm:grid-cols-12 sm:items-center">
              <span class="font-mono tabular-nums text-slate-400 sm:col-span-2">{{ item.year }}</span>
              <span class="font-medium text-slate-100 sm:col-span-4">{{ item.award }}</span>
              <span class="text-slate-300 sm:col-span-3">{{ item.project }}</span>
              <span class="text-right font-mono text-[11px] text-slate-400 sm:col-span-3">{{ item.organization }}</span>
            </div>
          }
        </div>
      </div>
    </section>
  `,
})
export class ChannelAbout {
  readonly state = inject(CrtState);
  readonly capabilities = CAPABILITIES;
  readonly recognition = RECOGNITION;
  readonly clients = CLIENT_ROSTER;
}
