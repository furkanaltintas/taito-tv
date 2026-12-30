import {DOCUMENT} from '@angular/common';
import {ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, untracked, viewChild} from '@angular/core';
import {CrtState} from '../../services/crt-state';
import {Reception} from '../../services/reception';
import {RemoteLink} from '../../services/remote-link';
import {SetFault} from '../../services/set-fault';
import {SoundFx} from '../../services/sound-fx';
import {Stage} from '../../services/stage';
import {TapeWind} from '../../services/tape-wind';
import {Antenna} from '../antenna/antenna';
import {ChannelNight} from '../channel-night/channel-night';
import {CrtGlass} from '../crt-glass/crt-glass';
import {CrtHelp} from '../crt-help/crt-help';
import {CrtOverlay} from '../crt-overlay/crt-overlay';
import {CrtRemote} from '../crt-remote/crt-remote';
import {CrtTestCard} from '../crt-test-card/crt-test-card';
import {LedClock} from '../led-clock/led-clock';

@Component({
  selector: 'app-crt-chassis',
  imports: [Antenna, ChannelNight, CrtGlass, CrtHelp, CrtOverlay, CrtRemote, CrtTestCard, LedClock],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'(document:visibilitychange)': 'watched.set(!document.hidden)'},
  template: `
    <div #cabinet class="cabinet" (pointerdown)="onCabinet($event)">
      <app-antenna />
      <app-led-clock class="clock" />

      <div class="well" [class.lit]="state.poweredOn()">
        <div class="tube">
          @if (state.poweredOn() || state.powerTransition() === 'off') {
            <div
              class="picture"
              [style.filter]="brightness()"
              [class.tube-on]="state.powerTransition() !== 'off'"
              [class.tube-off]="state.powerTransition() === 'off'"
            >
              <div class="h-full" [class.degauss]="state.degaussing()" [class.winding]="wind.direction()" [class.slipping]="fault.slipping()">
                <main
                  #screen
                  id="screen"
                  tabindex="-1"
                  class="screen"
                  [class.channel-lock]="state.switching()"
                  [style.filter]="convergence()"
                  [inert]="state.helpOpen() || remote.panelOpen()"
                >
                  @if (state.testCardActive()) {
                    <app-crt-test-card />
                  } @else if (reception.hiddenStation()) {
                    <app-channel-night />
                  } @else {
                    <ng-content />
                  }
                </main>
                @if (state.helpOpen()) {
                  <app-crt-help />
                }
                @if (remote.panelOpen()) {
                  <app-crt-remote />
                }
                <app-crt-overlay [switching]="state.switching()" />
              </div>
            </div>
          } @else {
            <button type="button" class="standby" (click)="state.togglePower()" [attr.aria-label]="state.copy.tv.powerOn">
              <i></i>
              <span>{{ state.copy.tv.offHint }}</span>
            </button>
          }
          <app-crt-glass />
          <!-- Red lands a little to the left and blue a little to the right, as on a tube that has aged. -->
          <svg class="guns" aria-hidden="true">
            @for (gun of guns; track gun.id) {
              <filter [attr.id]="gun.id" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
                <feColorMatrix in="SourceGraphic" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
                <feOffset in="r" [attr.dx]="-gun.shift" result="red" />
                <feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green" />
                <feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
                <feOffset in="b" [attr.dx]="gun.shift" result="blue" />
                <feBlend in="red" in2="green" mode="screen" result="rg" />
                <feBlend in="rg" in2="blue" mode="screen" />
              </filter>
            }
          </svg>
          <svg class="bezel" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
            <path fill-rule="evenodd" d="M-.1-.1H1.1V1.1H-.1ZM.04 .024 Q.5 -.012 .96 .024 Q.984 .026 .987 .06 Q1.009 .5 .987 .94 Q.984 .974 .96 .976 Q.5 1.012 .04 .976 Q.016 .974 .013 .94 Q-.009 .5 .013 .06 Q.016 .026 .04 .024Z" />
            <path class="gap" d="M.04 .024 Q.5 -.012 .96 .024 Q.984 .026 .987 .06 Q1.009 .5 .987 .94 Q.984 .974 .96 .976 Q.5 1.012 .04 .976 Q.016 .974 .013 .94 Q-.009 .5 .013 .06 Q.016 .026 .04 .024Z" />
            <path class="rim" d="M.04 .024 Q.5 -.012 .96 .024 Q.984 .026 .987 .06 Q1.009 .5 .987 .94 Q.984 .974 .96 .976 Q.5 1.012 .04 .976 Q.016 .974 .013 .94 Q-.009 .5 .013 .06 Q.016 .026 .04 .024Z" />
          </svg>
          <canvas class="lip" aria-hidden="true"></canvas>
        </div>
      </div>

      <aside class="panel" [attr.aria-label]="state.copy.tv.controls">
        <div class="control">
          <button
            type="button"
            class="dial dial-large"
            (click)="state.stepChannel(1)"
            (wheel)="onDialWheel($event)"
            [attr.aria-label]="state.copy.tv.nextChannel"
          >
            <span [style.transform]="'rotate(' + state.activeChannel().dialAngle + 'deg)'"></span>
          </button>
          <p>{{ state.copy.tv.channel }} {{ reception.hiddenStation() ? 88 : state.lost() ? '--' : +state.activeChannel().number }}</p>
        </div>

        <div class="control">
          <button
            type="button"
            class="dial"
            (click)="state.cycleDisplayMode()"
            [attr.aria-label]="state.copy.tv.picture + ': ' + pictureLabel()"
          >
            <span [style.transform]="'rotate(' + state.displayModeMeta().dialAngle + 'deg)'"></span>
          </button>
          <p>{{ state.copy.tv.picture }}: {{ pictureLabel() }}</p>
        </div>

        <div class="control">
          <input
            id="brightness"
            type="range"
            min="65"
            max="110"
            class="fader"
            [value]="state.brightness()"
            (input)="onBrightness($event)"
          />
          <label for="brightness">{{ state.copy.tv.brightness }}</label>
        </div>

        <div class="louvres" aria-hidden="true"></div>

        <button type="button" class="key w-full text-[0.8125rem]" (click)="state.triggerDegauss()">
          {{ state.copy.tv.degauss }}
        </button>
        <button
          type="button"
          class="key power w-full text-[0.8125rem]"
          (click)="state.togglePower()"
          [attr.aria-pressed]="state.poweredOn()"
        >
          <i #lamp [class.on]="state.poweredOn()"></i>{{ state.copy.tv.power }}
        </button>
      </aside>
    </div>
  `,
  styles: `
    :host { display: block; min-height: 0; }
    .cabinet {
      position: relative;
      display: grid;
      grid-template-columns: minmax(0, 1fr) 148px;
      gap: 18px;
      height: 100%;
      padding: 18px;
      border-radius: var(--radius-cabinet);
      cursor: pointer;
      background: linear-gradient(#2a2d2a, var(--plastic) 12%, var(--plastic-low));
      box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.14), 0 30px 50px -10px rgb(0 0 0 / 0.7), 0 0 150px 10px color-mix(in oklab, var(--light) 26%, transparent);
      transition: box-shadow 500ms;
    }
    .clock { position: absolute; top: -26px; right: 148px; z-index: 5; rotate: 2deg; }

    /* The bezel slopes in towards the glass and catches the light of the picture. */
    .well {
      position: relative;
      min-height: 0;
      padding: 12px;
      border-radius: 20px;
      --rim: var(--recess);
      background: var(--rim);
      box-shadow: 0 1px 0 rgb(255 255 255 / 0.07);
      transition: background 500ms;
    }
    .well::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 3px 10px #000; pointer-events: none; }
    .well.lit { --rim: color-mix(in oklab, var(--light) 26%, var(--recess)); }
    .tube { position: relative; isolation: isolate; container: tube / size; height: 100%; background: #0a0a0c; cursor: auto; }
    /* The barrel shape is laid over the picture: cutting the picture itself would cost a mask on every frame. */
    .bezel { position: absolute; inset: 0; z-index: 21; width: 100%; height: 100%; pointer-events: none; }
    .bezel path { fill: var(--rim); transition: fill 500ms; }
    /* Where glass meets plastic: a dark gap, then an edge that takes the light. */
    .bezel path.gap, .bezel path.rim { fill: none; vector-effect: non-scaling-stroke; }
    .gap { stroke: rgb(0 0 0 / 0.55); stroke-width: 5px; }
    .rim { stroke: color-mix(in oklab, var(--light) 55%, #0a0909); stroke-width: 1.5px; transition: stroke 500ms; }
    .guns { position: absolute; width: 0; height: 0; }
    .picture { height: 100%; overflow: hidden; }
    .screen { height: 100%; overflow-y: auto; overscroll-behavior: contain; background: var(--screen); outline: none; scrollbar-width: none; }
    .screen::-webkit-scrollbar { display: none; }

    .standby > * { position: relative; z-index: 21; }
    .standby { display: grid; place-content: center; justify-items: center; gap: 20px; width: 100%; height: 100%; color: var(--plate-muted); }
    .standby i { width: 14px; height: 14px; border-radius: 50%; background: var(--ember); transition: scale 200ms var(--ease-dial); }
    .standby:hover i { scale: 1.8; }

    .panel { display: flex; flex-direction: column; align-items: center; gap: 14px; min-height: 0; padding: 26px 0 4px; font-size: 0.8125rem; color: var(--plate-muted); }
    .control { display: grid; justify-items: center; gap: 8px; width: 100%; text-align: center; }
    .dial {
      width: 60px;
      height: 60px;
      padding: 7px;
      border-radius: 50%;
      background: repeating-conic-gradient(#0d0e0d 0 4deg, #343834 4deg 9deg);
      box-shadow: 0 5px 8px rgb(0 0 0 / 0.6);
    }
    .dial-large { width: 88px; height: 88px; padding: 9px; }
    .dial span { position: relative; display: block; width: 100%; height: 100%; border-radius: 50%; background: linear-gradient(#3b3f3b, #232623); transition: transform 380ms var(--ease-dial); }
    .dial span::after { content: ""; position: absolute; top: 8%; left: calc(50% - 2px); width: 4px; height: 34%; border-radius: 2px; background: var(--plate-text); }
    .dial:hover span { background: linear-gradient(#474c47, #2a2e2a); }
    .dial:active { scale: 0.97; }

    .louvres { flex: 1; width: 100%; min-height: 0; background: repeating-linear-gradient(#0b0c0b 0 4px, #2b2e2b 4px 5px, transparent 5px 11px); }
    .power i { width: 8px; height: 8px; border-radius: 50%; background: #4a2a1c; }
    .power i.on { background: var(--ember); }

    .fader { width: 100%; height: 28px; appearance: none; background: transparent; cursor: pointer; }
    .fader::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: var(--recess); box-shadow: 0 1px 0 rgb(255 255 255 / 0.1); }
    .fader::-moz-range-track { height: 4px; border-radius: 2px; background: var(--recess); }
    .fader::-webkit-slider-thumb { appearance: none; width: 14px; height: 26px; margin-top: -11px; border: 0; border-radius: 2px; background: linear-gradient(90deg, #cfc7b7 0 44%, #4b463e 44% 56%, #cfc7b7 56%); }
    .fader::-moz-range-thumb { width: 14px; height: 26px; border: 0; border-radius: 2px; background: linear-gradient(90deg, #cfc7b7 0 44%, #4b463e 44% 56%, #cfc7b7 56%); }

    /* Rendered in 3D: the page keeps only what is read and pressed. */
    .lip { display: none; position: absolute; inset: 0; z-index: 21; width: 100%; height: 100%; pointer-events: none; }
    :host-context(.staged) .lip { display: block; }
    :host-context(.staged) .bezel { display: none; }
    /* Keeps the straight edge of the picture safely under the surround. */
    :host-context(.staged) :is(.picture, app-crt-glass) { clip-path: inset(2px); }
    :host-context(.staged) .tube { background: none; }
    :host-context(.staged) :is(.cabinet, .well, .dial, .dial span, .louvres) { background: none; box-shadow: none; }
    :host-context(.staged) .control p, :host-context(.staged) .control label { color: var(--plate-text); }
    :host-context(.staged) .well::after, :host-context(.staged) .dial span::after { display: none; }

    /* On photographs the knobs stand still, so their marks are turned by the page. */
    :host-context(.printed) .dial span::after { display: block; top: 11%; left: calc(50% - 2.5%); width: 5%; height: 20%; }

    @media (max-height: 780px) {
      .louvres { visibility: hidden; }
      .panel { gap: 8px; padding-top: 18px; }
      .dial-large { width: 68px; height: 68px; }
      .dial:not(.dial-large) { width: 48px; height: 48px; }
    }
    @media (max-width: 1023px) {
      .cabinet { grid-template-columns: minmax(0, 1fr); padding: 8px; }
      .well { padding: 6px; border-radius: 14px; }
      .panel, .clock { display: none; }
    }
  `,
})
export class CrtChassis {
  readonly state = inject(CrtState);
  readonly reception = inject(Reception);
  readonly wind = inject(TapeWind);
  readonly fault = inject(SetFault);
  readonly remote = inject(RemoteLink);
  private readonly stage = inject(Stage);
  private readonly screen = viewChild<ElementRef<HTMLElement>>('screen');
  private readonly lamp = viewChild<ElementRef<HTMLElement>>('lamp');
  private readonly cabinet = viewChild.required<ElementRef<HTMLElement>>('cabinet');
  private wheelReady = true;
  /** Which way the last knock pushed the set. */
  private push = 1;

  readonly document = inject(DOCUMENT);
  /** False while the visitor is in another tab, where a crackling television would only puzzle them. */
  readonly watched = signal(true);

  readonly brightness = computed(() =>
    this.state.brightness() === 100 ? null : `brightness(${this.state.brightness() / 100})`,
  );
  readonly guns = [
    {id: 'guns-classic', shift: 0.6},
    {id: 'guns-broadcast', shift: 1.4},
  ];
  /** The colour shift. A shader cannot reach live HTML, so the browser's own filter splits the channels. A game gets the frames instead. */
  readonly convergence = computed(() => (this.state.displayMode() === 'crisp' || this.state.gameOn() || this.stage.slow() ? null : `url(#guns-${this.state.displayMode()})`));
  readonly pictureLabel = computed(() => this.state.copy.tv.pictureModes[this.state.displayMode()]);

  constructor() {
    effect(() => {
      if (!this.reception.hiddenStation()) return;
      untracked(() => this.state.showOsd('CH 88', '', 1800));
      this.state.announcement.set(this.state.copy.night.title);
    });
    const sfx = inject(SoundFx);
    effect(() => sfx.setTube(!this.state.muted() && this.state.poweredOn() && this.watched()));
    // The lamp answers every press of the remote, here or on a phone.
    effect(() => {
      if (this.remote.signals()) this.lamp()?.nativeElement.animate?.([{background: '#ffe2c9', boxShadow: '0 0 12px 3px #ff5c1f'}, {background: '#4a2a1c', boxShadow: 'none', offset: 0.5}, {}], {duration: 320});
    });
    effect(() => {
      if (this.fault.knocks()) untracked(() => this.jump());
    });
    // A new page starts at the top, and focus follows if the link that led here is gone.
    effect(() => {
      this.state.activeChannelId();
      this.state.tapeId();
      untracked(() => this.remote.panelOpen.set(false));
      const el = this.screen()?.nativeElement;
      if (!el?.isConnected || !el.scrollTo) return;
      el.scrollTo(0, 0);
      setTimeout(() => {
        if (document.activeElement === document.body && this.state.hasNavigated) {
          el.focus({preventScroll: true});
        }
      });
    });
  }

  /** Bare plastic takes the knock. While the picture slips, a tap on the glass counts too. */
  onCabinet(event: PointerEvent): void {
    const target = event.target as HTMLElement;
    if (event.button !== 0 || target.closest(this.fault.slipping() ? 'aside button, input, label, app-antenna' : 'button, input, label, app-antenna, .tube')) return;
    const box = this.cabinet().nativeElement.getBoundingClientRect();
    this.push = event.clientX < box.left + box.width / 2 ? 1 : -1;
    this.fault.knock();
  }

  private jump(): void {
    if (this.state.reducedMotion()) return;
    const d = this.push;
    this.cabinet().nativeElement.animate?.(
      [
        {transform: 'none'},
        {transform: `translate(${7 * d}px, 2px) rotate(${0.55 * d}deg)`, offset: 0.16},
        {transform: `translate(${-4 * d}px, 0) rotate(${-0.3 * d}deg)`, offset: 0.42},
        {transform: `translate(${2 * d}px, 0) rotate(${0.12 * d}deg)`, offset: 0.7},
        {transform: 'none'},
      ],
      {duration: 380, easing: 'ease-out'},
    );
  }

  onBrightness(event: Event): void {
    this.state.setBrightness(Number((event.target as HTMLInputElement).value));
  }

  onDialWheel(event: WheelEvent): void {
    event.preventDefault();
    if (!this.wheelReady || Math.abs(event.deltaY) < 4) return;
    this.wheelReady = false;
    setTimeout(() => (this.wheelReady = true), 350);
    this.state.stepChannel(event.deltaY > 0 ? 1 : -1);
  }
}
