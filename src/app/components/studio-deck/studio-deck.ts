import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {PROJECTS} from '../../data/projects';
import {CrtState} from '../../services/crt-state';
import {Icon} from '../icon/icon';

/** The deck plays projects: the open case study is the loaded tape. */
@Component({
  selector: 'app-studio-deck',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="deck" [class.loaded]="tape()" [attr.aria-label]="state.t().deck.label">
      <div class="bay">
        <a class="window" [routerLink]="tape() ? null : ['/work', first.id]" [attr.aria-label]="tape() ? null : state.t().deck.load">
          <span class="reel" [class.spin]="spinning()" aria-hidden="true"></span>
          <span class="label">
            @if (tape(); as project) {
              <b>{{ project.title }}</b> {{ project.year }}
            } @else {
              {{ state.t().deck.empty }}
            }
          </span>
          <span class="reel" [class.spin]="spinning()" aria-hidden="true"></span>
        </a>
        <div class="transport">
          @if (tape()) {
            <a class="key" [routerLink]="['/work', neighbour(-1).id]" [attr.aria-label]="state.t().deck.prev"><app-icon name="prev" /></a>
            <a class="key" [routerLink]="['/work', neighbour(1).id]" [attr.aria-label]="state.t().deck.next"><app-icon name="next" /></a>
            <a class="key" routerLink="/work" [attr.aria-label]="state.t().deck.eject"><app-icon name="eject" /></a>
          } @else {
            <a class="key load" [routerLink]="['/work', first.id]" [attr.aria-label]="state.t().deck.load"><app-icon name="play" /><span>{{ state.t().deck.load }}</span></a>
          }
        </div>
      </div>

      <div class="switches">
        <button type="button" class="key" (click)="state.toggleMute()" [attr.aria-pressed]="!state.muted()" [attr.aria-label]="soundLabel()" [title]="soundLabel()">
          <app-icon [name]="state.muted() ? 'soundOff' : 'sound'" />
        </button>
        <button type="button" class="key" (click)="state.toggleAmbientLoop()" [attr.aria-label]="motionLabel()" [title]="motionLabel()">
          <app-icon [name]="state.ambientLoop() ? 'pause' : 'play'" />
        </button>
        <button type="button" class="key" (click)="state.toggleLighting()" [attr.aria-pressed]="lampOn()" [attr.aria-label]="lampLabel()" [title]="lampLabel()">
          <app-icon name="lamp" />
        </button>
        <button type="button" class="key help" (click)="state.toggleHelp()" [attr.aria-label]="state.t().deck.help" [title]="state.t().deck.help">
          <app-icon name="help" />
        </button>
        <button type="button" class="key small-only" (click)="state.togglePower()" [attr.aria-pressed]="state.poweredOn()" [attr.aria-label]="state.poweredOn() ? state.t().tv.powerOff : state.t().tv.powerOn">
          <app-icon name="power" />
        </button>
      </div>
    </section>
  `,
  styles: `
    .deck { display: flex; justify-content: space-between; gap: 24px; height: 68px; padding: 11px 18px 0; border-radius: 4px 4px 10px 10px; background: linear-gradient(#252825, var(--plastic-low) 30%); box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.1), 0 18px 24px -6px rgb(0 0 0 / 0.7); }
    .bay, .transport, .switches { display: flex; gap: 8px; }
    .bay { gap: 14px; min-width: 0; }
    .window { display: flex; align-items: center; gap: 12px; width: 330px; height: 42px; padding: 0 12px; border-radius: 3px; background: var(--recess); box-shadow: inset 0 2px 5px #000; color: var(--plate-muted); font-size: 0.875rem; }
    .label { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; text-align: center; line-height: 28px; border-radius: 2px; }
    .loaded .label { background: var(--bone); color: var(--ink); }
    .reel { flex: none; width: 24px; height: 24px; border-radius: 50%; background: radial-gradient(circle, var(--recess) 0 26%, transparent 27%), repeating-conic-gradient(var(--plate-faint) 0 22deg, #222 22deg 60deg); opacity: 0.35; }
    .loaded .reel { opacity: 1; }
    .spin { animation: reel 3.6s linear infinite; }
    .load { white-space: nowrap; padding: 0 14px; font-size: 0.875rem; font-weight: 600; }
    .small-only { display: none; }
    @keyframes reel { to { rotate: 360deg; } }

    @media (max-width: 1023px) {
      .deck { height: 60px; padding: 8px 10px 0; gap: 10px; }
      .key { min-width: 42px; }
      .small-only { display: inline-flex; }
      .help { display: none; }
      .bay { flex: 1; }
      .window { flex: 1; width: auto; }
    }
    @media (max-width: 639px) {
      .window { display: none; }
      .switches { gap: 6px; }
      .load { padding: 0 12px; }
    }
    @media (max-width: 359px) { .load span { display: none; } }
    @media (max-width: 1023px) and (hover: hover) { .help { display: inline-flex; } }
    @media (max-width: 480px) { .help { display: none !important; } }
  `,
})
export class StudioDeck {
  readonly state = inject(CrtState);
  readonly first = PROJECTS[0];

  readonly tape = computed(() => PROJECTS.find((project) => project.id === this.state.projectId()) ?? null);
  readonly spinning = computed(
    () => !!this.tape() && this.state.poweredOn() && this.state.ambientLoop() && !this.state.reducedMotion(),
  );
  readonly lampOn = computed(() => this.state.lightingMode() === 'studio');

  readonly soundLabel = computed(() => this.state.t().deck[this.state.muted() ? 'soundOn' : 'soundOff']);
  readonly motionLabel = computed(() => this.state.t().deck[this.state.ambientLoop() ? 'motionOff' : 'motionOn']);
  readonly lampLabel = computed(() => this.state.t().deck[this.lampOn() ? 'lampOff' : 'lampOn']);

  neighbour(step: 1 | -1) {
    const index = PROJECTS.findIndex((project) => project.id === this.state.projectId());
    return PROJECTS[(index + step + PROJECTS.length) % PROJECTS.length];
  }
}
