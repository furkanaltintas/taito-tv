import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {CASE_STUDIES, CaseStudy, WorkCategory} from '../../data/studio-data';
import {CrtState} from '../../services/crt-state';

@Component({
  selector: 'app-channel-work',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-label="Selected works channel"
      class="relative min-h-full bg-[#0b1016] p-6 sm:p-8"
    >
      @if (state.selectedProject(); as project) {
        <!-- In-Screen Case Study Detail View -->
        <article class="flex h-full flex-col gap-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <button
              type="button"
              (click)="state.closeProject()"
              class="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              <mat-icon class="text-[16px]">arrow_back</mat-icon>
              <span>{{ state.copy().work.allWorks }}</span>
            </button>

            <div class="flex items-center gap-2">
              <button
                type="button"
                (click)="stepProject(-1)"
                class="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-white/[0.03] text-slate-200 hover:bg-white/10"
                aria-label="Previous project"
              >
                <mat-icon class="text-[18px]">chevron_left</mat-icon>
              </button>
              <span class="font-mono text-xs tabular-nums text-slate-400">
                {{ project.index }} / {{ allProjects.length.toString().padStart(2, '0') }}
              </span>
              <button
                type="button"
                (click)="stepProject(1)"
                class="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-white/[0.03] text-slate-200 hover:bg-white/10"
                aria-label="Next project"
              >
                <mat-icon class="text-[18px]">chevron_right</mat-icon>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <!-- Media frame -->
            <div class="overflow-hidden rounded-xl border border-white/10 bg-[#121820] lg:col-span-7">
              @if (project.image) {
                <img
                  [src]="project.image"
                  [alt]="project.imageAlt"
                  referrerpolicy="no-referrer"
                  class="aspect-[16/10] w-full object-cover"
                />
              } @else {
                <div class="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-[#101816] p-8">
                  <svg viewBox="0 0 400 240" class="h-full w-full" aria-hidden="true">
                    <defs>
                      <pattern id="kuro-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                        <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(63,208,157,0.14)" stroke-width="1" />
                      </pattern>
                    </defs>
                    <rect width="400" height="240" fill="url(#kuro-grid)" />
                    <circle cx="200" cy="120" r="76" fill="none" stroke="#3fd09d" stroke-width="2" opacity="0.85" />
                    <circle cx="200" cy="120" r="46" fill="none" stroke="#eef2f5" stroke-width="1" opacity="0.45" />
                    <circle cx="200" cy="120" r="14" fill="#3fd09d" />
                    <line x1="60" y1="120" x2="340" y2="120" stroke="rgba(238,242,245,0.28)" stroke-width="1" />
                  </svg>
                </div>
              }
            </div>

            <!-- Editorial details -->
            <div class="flex flex-col gap-4 lg:col-span-5">
              <p class="font-mono text-xs text-slate-400">
                {{ project.client }} · {{ project.year }} · {{ state.copy().work.categories[project.category] }}
              </p>
              <h2 class="text-balance font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
                {{ project.title }}
              </h2>
              <p class="text-sm leading-relaxed text-slate-300">
                {{ project.summary }}
              </p>

              <dl class="mt-1 space-y-3 border-t border-white/10 pt-4 text-sm">
                <div>
                  <dt class="font-mono text-[11px] text-slate-400">{{ state.copy().work.role }}</dt>
                  <dd class="mt-0.5 text-slate-100">{{ project.role }}</dd>
                </div>
                <div>
                  <dt class="font-mono text-[11px] text-slate-400">{{ state.copy().work.challenge }}</dt>
                  <dd class="mt-0.5 leading-relaxed text-slate-300">{{ project.challenge }}</dd>
                </div>
                <div>
                  <dt class="font-mono text-[11px] text-slate-400">{{ state.copy().work.outcome }}</dt>
                  <dd class="mt-0.5 leading-relaxed text-slate-200">{{ project.outcome }}</dd>
                </div>
                <div>
                  <dt class="font-mono text-[11px] text-slate-400">{{ state.copy().work.impact }}</dt>
                  <dd class="mt-0.5 font-medium tabular-nums" [style.color]="project.accent">{{ project.metric }}</dd>
                </div>
                <div>
                  <dt class="font-mono text-[11px] text-slate-400">{{ state.copy().work.deliverables }}</dt>
                  <dd class="mt-0.5 text-slate-300">{{ project.deliverables.join(' · ') }}</dd>
                </div>
              </dl>
            </div>
          </div>
        </article>
      } @else {
        <!-- Selected Works Archive View -->
        <div class="flex flex-col gap-6">
          <div class="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end">
            <div>
              <p class="font-mono text-xs text-[#f5b731]">{{ state.copy().work.kicker }}</p>
              <h2 class="mt-1 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {{ state.copy().work.title }}
              </h2>
            </div>

            <!-- Interactive Filter Segmented Control -->
            <div
              role="group"
              aria-label="Filter projects by category"
              class="inline-flex w-fit items-center gap-1 rounded-lg border border-white/10 bg-[#121820] p-1"
            >
              @for (cat of categories; track cat) {
                <button
                  type="button"
                  (click)="activeCategory.set(cat)"
                  class="min-h-9 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                  [class]="activeCategory() === cat
                    ? 'bg-[#f5b731] text-[#0c1015]'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'"
                  [attr.aria-pressed]="activeCategory() === cat"
                >
                  {{ state.copy().work.categories[cat] }}
                </button>
              }
            </div>
          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            @for (project of filteredProjects(); track project.id; let idx = $index) {
              <button
                type="button"
                (click)="state.openProject(project)"
                class="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#11171e] text-left transition-colors duration-200 hover:border-white/25"
                [class.md:col-span-2]="idx === 0 && activeCategory() === 'All'"
              >
                <div class="relative w-full overflow-hidden bg-[#161e27]" [class]="idx === 0 && activeCategory() === 'All' ? 'aspect-[21/9]' : 'aspect-[16/10]'">
                  @if (project.image) {
                    <img
                      [src]="project.image"
                      [alt]="project.imageAlt"
                      loading="lazy"
                      referrerpolicy="no-referrer"
                      class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  } @else {
                    <div class="flex h-full w-full items-center justify-center bg-[#0f1715]">
                      <svg viewBox="0 0 360 180" class="h-full w-full" aria-hidden="true">
                        <defs>
                          <pattern id="kuro-thumb-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(63,208,157,0.12)" stroke-width="1" />
                          </pattern>
                        </defs>
                        <rect width="360" height="180" fill="url(#kuro-thumb-grid)" />
                        <circle cx="180" cy="90" r="54" fill="none" stroke="#3fd09d" stroke-width="1.8" opacity="0.85" />
                        <circle cx="180" cy="90" r="30" fill="none" stroke="#eef2f5" stroke-width="1" opacity="0.45" />
                        <circle cx="180" cy="90" r="10" fill="#3fd09d" />
                      </svg>
                    </div>
                  }
                  <div
                    aria-hidden="true"
                    class="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1016]/75 via-transparent to-transparent"
                  ></div>
                </div>

                <div class="flex flex-1 flex-col justify-between gap-2 p-4">
                  <div>
                    <p class="font-mono text-[11px] tabular-nums text-slate-400">
                      {{ project.index }} · {{ project.category }} · {{ project.year }}
                    </p>
                    <h3 class="mt-1 flex items-center justify-between gap-2 font-display text-lg font-bold text-slate-100 group-hover:text-[#f5b731]">
                      <span>{{ project.title }}</span>
                      <mat-icon class="text-[18px] text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#f5b731]">
                        north_east
                      </mat-icon>
                    </h3>
                    <p class="mt-1 text-xs leading-relaxed text-slate-300">
                      {{ project.summary }}
                    </p>
                  </div>
                </div>
              </button>
            }
          </div>
        </div>
      }
    </section>
  `,
})
export class ChannelWork {
  readonly state = inject(CrtState);
  readonly allProjects = CASE_STUDIES;
  readonly categories: WorkCategory[] = ['All', 'Web', 'Motion', 'Systems'];
  readonly activeCategory = signal<WorkCategory>('All');

  readonly filteredProjects = computed<CaseStudy[]>(() => {
    const cat = this.activeCategory();
    if (cat === 'All') {
      return this.allProjects;
    }
    return this.allProjects.filter((p) => p.category === cat);
  });

  stepProject(delta: number): void {
    const current = this.state.selectedProject();
    if (!current) return;
    const idx = this.allProjects.findIndex((p) => p.id === current.id);
    const nextIdx = (idx + delta + this.allProjects.length) % this.allProjects.length;
    this.state.openProject(this.allProjects[nextIdx]);
  }
}
