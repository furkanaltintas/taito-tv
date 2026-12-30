import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {CrtState} from '../../services/crt-state';

@Component({
  selector: 'app-crt-help',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="teletext-help-title"
      class="absolute inset-0 z-35 flex items-center justify-center bg-[#06090e]/92 p-5 backdrop-blur-[2px]"
    >
      <div class="w-full max-w-lg rounded-xl border border-white/15 bg-[#0e141c] p-5 shadow-2xl">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <div class="flex items-center gap-2">
            <span class="font-mono text-xs text-[#ffd166]">P.100</span>
            <h2 id="teletext-help-title" class="font-display text-lg font-bold text-white">
              {{ state.copy().help.title }}
            </h2>
          </div>
          <button
            type="button"
            (click)="state.toggleHelp()"
            class="inline-flex min-h-8 items-center gap-1 rounded border border-white/15 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-slate-200 hover:bg-white/10"
          >
            <mat-icon class="text-[14px]">close</mat-icon>
            <span>{{ state.copy().help.close }}</span>
          </button>
        </div>

        <dl class="mt-4 divide-y divide-white/[0.06]">
          @for (item of state.copy().help.items; track item.key) {
            <div class="grid grid-cols-12 items-center gap-3 py-2 text-xs">
              <dt class="col-span-4 font-mono font-semibold text-[#ffd166] sm:col-span-3">
                {{ item.key }}
              </dt>
              <dd class="col-span-8 text-slate-200 sm:col-span-9">
                {{ item.desc }}
              </dd>
            </div>
          }
        </dl>
      </div>
    </div>
  `,
})
export class CrtHelp {
  readonly state = inject(CrtState);
}
