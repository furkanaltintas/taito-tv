import {isPlatformBrowser} from '@angular/common';
import {ChangeDetectionStrategy, Component, OnDestroy, PLATFORM_ID, computed, effect, inject, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {TAPES} from '../../data/projects';
import {CrtState} from '../../services/crt-state';
import {RemoteLink} from '../../services/remote-link';
import {TapeWind} from '../../services/tape-wind';
import {Icon} from '../icon/icon';
import {TapeSpine} from '../tape-spine/tape-spine';
import {WindKey} from './wind-key';

/** The deck plays projects: the open case study is the loaded tape. */
@Component({
  selector: 'app-studio-deck',
  imports: [Icon, RouterLink, TapeSpine, WindKey],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'onKeydown($event)',
    '(window:keyup)': 'onKeyup($event)',
    '(window:blur)': 'wind.stop()',
  },
  template: `
    <section class="deck" [attr.aria-label]="state.copy.deck.label">
      <div class="bay">
        <a
          class="window tape-slot"
          [class.open]="state.deckOpen()"
          [routerLink]="target() ? '/work' : ['/work', first.id]"
          [attr.aria-label]="target() ? state.copy.deck.eject : state.copy.deck.load"
          [title]="target() ? state.copy.deck.eject : state.copy.deck.load"
        >
          <span class="tape-seat">
            @if (tape(); as project) {
              <app-tape-spine [project]="project" />
            }
          </span>
          @if (!tape() && !state.deckOpen()) {
            <span class="empty">{{ state.copy.deck.empty }}</span>
          }
          <span class="flap" aria-hidden="true"></span>
        </a>
        <div class="transport">
          @if (target()) {
            <a class="key" [routerLink]="['/work', neighbour(-1).id]" [appWindKey]="-1" [attr.aria-label]="state.copy.deck.prev"><app-icon name="prev" /></a>
            <button type="button" class="key wind" [appWindKey]="-1" [class.down]="wind.direction() < 0" [attr.aria-label]="state.copy.deck.rewind" [title]="state.copy.deck.rewind"><app-icon name="rewind" /></button>
            <button type="button" class="key wind" [appWindKey]="1" [class.down]="wind.direction() > 0" [attr.aria-label]="state.copy.deck.forward" [title]="state.copy.deck.forward"><app-icon name="forward" /></button>
            <a class="key" [routerLink]="['/work', neighbour(1).id]" [appWindKey]="1" [attr.aria-label]="state.copy.deck.next"><app-icon name="next" /></a>
            <a class="key" routerLink="/work" [attr.aria-label]="state.copy.deck.eject"><app-icon name="eject" /></a>
          } @else {
            <a class="key load" [routerLink]="['/work', first.id]" [attr.aria-label]="state.copy.deck.load"><app-icon name="play" /><span>{{ state.copy.deck.load }}</span></a>
          }
        </div>
      </div>

      <!-- Tape counter: runs while a tape plays, races while it is wound, holds when motion is paused. -->
      <p class="counter" [class.lit]="tape() && state.poweredOn()" aria-hidden="true">
        <app-icon [name]="wind.direction() < 0 ? 'rewind' : wind.direction() > 0 ? 'forward' : spinning() ? 'play' : 'pause'" />{{ counter() }}
      </p>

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
        <button type="button" class="key help remote-key" (click)="remote.held() ? remote.putAway() : remote.pickUp()" [class.down]="remote.held() || remote.phones() > 0" [attr.aria-pressed]="remote.held()" [attr.aria-label]="state.copy.remote.pickUp" [title]="state.copy.remote.pickUp">
          <app-icon name="remote" />
        </button>
        <button type="button" class="key help" (click)="state.toggleHelp()" [attr.aria-label]="state.copy.deck.help" [title]="state.copy.deck.help">
          <app-icon name="help" />
        </button>
        <button type="button" class="key small-only" (click)="state.togglePower()" [attr.aria-pressed]="state.poweredOn()" [attr.aria-label]="state.poweredOn() ? state.copy.tv.powerOff : state.copy.tv.powerOn">
          <app-icon name="power" />
        </button>
      </div>
    </section>
  `,
  styles: `
    .deck { display: flex; justify-content: space-between; gap: 24px; height: 74px; padding: 11px 18px 0; border-radius: 4px 4px 10px 10px; background: linear-gradient(#252825, var(--plastic-low) 30%); box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.1), 0 18px 24px -6px rgb(0 0 0 / 0.7); }
    .bay, .transport, .switches { display: flex; gap: 8px; }
    .transport, .switches { padding-top: 3px; }
    .bay { gap: 14px; min-width: 0; }
    /* The mouth is a little larger than the tape, so its dark sides show how deep it goes. */
    .window { position: relative; display: block; flex: 0 1 330px; width: 330px; min-width: 0; height: 48px; padding: 4px 5px; border-radius: 4px; background: linear-gradient(#020202, #0c0d0c); box-shadow: 0 1px 0 rgb(255 255 255 / 0.1), 0 0 0 1px #000; color: var(--plate-muted); font-size: 0.875rem; perspective: 420px; }
    .tape-seat { position: relative; display: block; height: 100%; }
    .empty { position: absolute; inset: 0; display: grid; place-items: center; }
    app-tape-spine { transform: scale(0.965); filter: brightness(0.84); }
    /* The mechanism pulls the tape the last few millimetres in. */
    app-tape-spine { animation: seat 340ms cubic-bezier(0.5, 0, 0.2, 1); }
    @keyframes seat { 0% { transform: none; filter: none; } 70% { transform: scale(0.955); } }
    /* Under the pointer the tape comes forward a little: a press takes it out. */
    app-tape-spine { transition: transform 180ms var(--ease-out), filter 180ms; }
    @media (hover: hover) { .window:hover app-tape-spine { transform: scale(0.99); filter: none; } }
    .window:active app-tape-spine { transform: scale(0.95); }
    /* Shadow of the lip on the tape. */
    .window::before { content: ""; position: absolute; inset: 0; z-index: 1; border-radius: inherit; box-shadow: inset 0 9px 9px -4px rgb(0 0 0 / 0.85), inset 0 0 0 1px #000; pointer-events: none; }
    .open::before { opacity: 0; }
    /* Smoked flap over the mouth. It swings in to let a tape through. */
    .flap { position: absolute; inset: 0; z-index: 2; border-radius: inherit; background: linear-gradient(rgb(255 255 255 / 0.13), rgb(255 255 255 / 0.02) 9%, transparent 60%, rgb(255 255 255 / 0.03)); box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.06); transform-origin: 50% 0; transition: transform 220ms var(--ease-out); pointer-events: none; }
    .open .flap { transform: rotateX(82deg); }

    .counter { display: flex; align-items: center; gap: 10px; height: 48px; margin-left: auto; padding: 0 16px; border-radius: 4px; background: #060606; box-shadow: inset 0 2px 5px #000, 0 1px 0 rgb(255 255 255 / 0.1); font-family: var(--font-display); font-size: 1.125rem; font-weight: 600; font-variant-numeric: tabular-nums; color: #35332a; }
    .counter.lit { color: #f3dc8f; }
    .counter app-icon { font-size: 0.875rem; }
    .load { white-space: nowrap; padding: 0 14px; font-size: 0.875rem; font-weight: 600; }
    .small-only { display: none; }
    .key { flex: none; }
    .down { transform: translateY(2px); background: #2b2e2b; box-shadow: 0 1px 0 #0c0d0c; color: #f3dc8f; }
    :host-context(.staged) .deck { background: none; box-shadow: none; }
    @media (max-width: 1199px) { .counter { display: none; } }

    @media (max-width: 1023px) {
      /* No room for wind keys here: previous and next wind when held. */
      .wind { display: none; }
      .transport, .switches { padding-top: 0; }
      .deck { height: 68px; padding: 8px 10px 0; gap: 10px; }
      .key { min-width: 42px; }
      .small-only { display: inline-flex; }
      .help { display: none; }
      .bay { flex: 1; }
      .window { flex: 1; width: auto; }
    }
    /* On a phone the slot gets its own row, so the tape still has somewhere to go. */
    @media (max-width: 639px) {
      .deck { flex-wrap: wrap; height: 112px; gap: 8px 6px; }
      .bay { display: contents; }
      .window { flex: none; order: -1; width: 100%; height: 48px; }
      .switches { gap: 6px; }
      .load { padding: 0 12px; }
    }
    @media (max-width: 359px) { .load span { display: none; } }
    @media (max-width: 1023px) and (hover: hover) { .help { display: inline-flex; } }
    @media (max-width: 480px) { .help { display: none !important; } }
  `,
})
export class StudioDeck implements OnDestroy {
  readonly state = inject(CrtState);
  readonly wind = inject(TapeWind);
  readonly remote = inject(RemoteLink);
  readonly first = TAPES[0];

  readonly tape = computed(() => TAPES.find((project) => project.id === this.state.tapeId()) ?? null);
  /** The buttons follow the request, so pressing next twice quickly moves two tapes on. */
  readonly target = computed(() => this.state.projectId());
  readonly spinning = computed(
    () => !!this.tape() && this.state.poweredOn() && this.state.ambientLoop() && !this.state.reducedMotion(),
  );
  readonly lampOn = computed(() => this.state.lightingMode() === 'studio');

  readonly soundLabel = computed(() => this.state.copy.deck[this.state.muted() ? 'soundOn' : 'soundOff']);
  readonly motionLabel = computed(() => this.state.copy.deck[this.state.ambientLoop() ? 'motionOff' : 'motionOn']);
  readonly lampLabel = computed(() => this.state.copy.deck[this.lampOn() ? 'lampOff' : 'lampOn']);

  private readonly seconds = signal(0);
  readonly counter = computed(() => {
    const total = this.seconds();
    return [total / 3600, (total / 60) % 60, total % 60].map((part) => String(Math.floor(part)).padStart(2, '0')).join(':');
  });
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
    effect(() => {
      this.state.tapeId();
      this.seconds.set(0);
    });
    effect(() => {
      clearInterval(this.timer);
      if (!isBrowser) return;
      const direction = this.wind.direction();
      if (direction) {
        this.timer = setInterval(() => this.seconds.update((s) => Math.max(0, s + direction * 7)), 60);
      } else if (this.spinning()) {
        this.timer = setInterval(() => this.seconds.update((s) => s + 1), 1000);
      }
    });
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  /** R and F wind for as long as they are held. */
  onKeydown(event: KeyboardEvent): void {
    const direction = {r: -1, f: 1}[event.key.toLowerCase()] as -1 | 1 | undefined;
    if (!direction || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (this.state.tapeId()) this.wind.start(direction);
  }

  onKeyup(event: KeyboardEvent): void {
    if (/^[rf]$/i.test(event.key)) this.wind.stop();
  }

  neighbour(step: 1 | -1) {
    const index = TAPES.findIndex((project) => project.id === this.state.projectId());
    return TAPES[(index + step + TAPES.length) % TAPES.length];
  }
}
