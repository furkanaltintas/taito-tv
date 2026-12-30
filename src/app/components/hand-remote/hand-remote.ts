import {ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, effect, inject, signal, untracked, viewChild} from '@angular/core';
import {CHANNELS} from '../../data/channels';
import {Command} from '../../data/remote';
import {CrtState} from '../../services/crt-state';
import {RemoteLink} from '../../services/remote-link';
import {Icon} from '../icon/icon';
import {Logo} from '../logo/logo';

const WIDTH = 172;
const HEIGHT = 508;

/** Where the remote is and how it leans: x, y, turn around each axis, size. */
type Pose = [x: number, y: number, rx: number, ry: number, rz: number, size: number];

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/**
 * The remote that belongs to the set. It waits in the corner of the desk, and once picked up it hangs
 * from the pointer: it swings when carried, leans towards the hand and stays where it is let go.
 */
@Component({
  selector: 'app-hand-remote',
  imports: [Icon, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.held]': 'link.held()',
    '[class.carried]': 'carried()',
    '(window:resize)': 'settle(true)',
    '(window:pointermove)': 'lean($event)',
  },
  template: `
    <div #body class="body" role="group" [attr.aria-label]="state.copy.remote.name" (pointerdown)="grab($event)" (pointermove)="carry($event)" (pointerup)="letGo()" (pointercancel)="letGo()">
      <span class="shadow"></span><span class="back"></span><span class="edge left"></span><span class="edge right"></span><span class="edge top"><i #led></i></span><span class="edge bottom"></span>
      <div class="face" [attr.inert]="link.held() ? null : ''">
        <div class="row">
          <button #first type="button" class="rubber power" (click)="press('power')" [attr.aria-label]="state.poweredOn() ? state.copy.tv.powerOff : state.copy.tv.powerOn"></button>
          <button type="button" class="rubber" (click)="link.togglePanel()" [attr.aria-label]="state.copy.remote.open" [title]="state.copy.remote.open"><app-icon name="phone" /></button>
          <button type="button" class="rubber" (click)="link.putAway()" [attr.aria-label]="state.copy.remote.putAway" [title]="state.copy.remote.putAway"><app-icon name="close" /></button>
        </div>
        <div class="keys">
          @for (channel of channels; track channel.id) {
            <button type="button" class="rubber" [class.lit]="state.poweredOn() && !state.lost() && state.activeChannelId() === channel.id" (click)="press(channel.id)"><b>{{ +channel.number }}</b><small>{{ state.copy.nav[channel.id] }}</small></button>
          }
          <button type="button" class="rubber" (click)="press('knock')"><i class="fist"></i><small>{{ state.copy.remote.knock }}</small></button>
          <button type="button" class="rubber" (pointerdown)="wind('rewind')" (pointerup)="stop()" (pointerleave)="stop()" (pointercancel)="stop()" [attr.aria-label]="state.copy.deck.rewind"><app-icon name="rewind" /></button>
          <button type="button" class="rubber" (click)="press('tape')" [attr.aria-label]="state.projectId() ? state.copy.deck.eject : state.copy.deck.load"><app-icon [name]="state.projectId() ? 'eject' : 'play'" /></button>
          <button type="button" class="rubber" (pointerdown)="wind('forward')" (pointerup)="stop()" (pointerleave)="stop()" (pointercancel)="stop()" [attr.aria-label]="state.copy.deck.forward"><app-icon name="forward" /></button>
        </div>
        <div class="rockers">
          <div class="rocker">
            <button type="button" class="rubber" (click)="step(1)" [attr.aria-label]="state.copy.tv.nextChannel"><i class="up"></i></button>
            <small>{{ state.copy.remote.channelKey }}</small>
            <button type="button" class="rubber" (click)="step(-1)" [attr.aria-label]="state.copy.tv.previousChannel"><i class="up"></i></button>
          </div>
          <div class="switches">
            <button type="button" class="rubber" (click)="press('sound')" [attr.aria-pressed]="!state.muted()" [attr.aria-label]="state.muted() ? state.copy.deck.soundOn : state.copy.deck.soundOff"><app-icon [name]="state.muted() ? 'soundOff' : 'sound'" /></button>
            <button type="button" class="rubber" (click)="press('light')" [attr.aria-pressed]="state.lightingMode() === 'studio'" [attr.aria-label]="state.lightingMode() === 'studio' ? state.copy.deck.lampOff : state.copy.deck.lampOn"><app-icon name="lamp" /></button>
          </div>
          <div class="rocker">
            <button type="button" class="rubber" (click)="press('next')" [attr.aria-label]="state.copy.deck.next"><i class="up"></i></button>
            <small>{{ state.copy.remote.tapeIn }}</small>
            <button type="button" class="rubber" (click)="press('prev')" [attr.aria-label]="state.copy.deck.prev"><i class="up"></i></button>
          </div>
        </div>
        <app-logo />
      </div>
      @if (!link.held()) {
        <button #pick type="button" class="pick" (click)="link.pickUp()" [attr.aria-label]="state.copy.remote.pickUp" [title]="state.copy.remote.pickUp"></button>
      }
    </div>
  `,
  styles: `
    :host { position: fixed; inset: 0; z-index: 25; overflow: hidden; pointer-events: none; perspective: 1300px; user-select: none; -webkit-user-select: none; }
    .body { --deep: 24px; position: absolute; top: 0; left: 0; width: 172px; height: 508px; visibility: hidden; transform-style: preserve-3d; pointer-events: auto; touch-action: none; cursor: grab; }
    .carried .body, .carried .body * { cursor: grabbing; }
    .body > * { position: absolute; }

    /* A box of moulded plastic: a waisted front, four sides and a shadow that spreads as it is lifted. */
    .face { inset: 0; display: flex; flex-direction: column; gap: 20px; padding: 20px 17px 14px; transform: translateZ(12px); border-radius: 18px 18px 26px 26px; color: var(--plate-text); background: radial-gradient(rgb(255 255 255 / 0.05) 0.6px, transparent 0.8px) 0 0 / 3px 3px, linear-gradient(100deg, #4b4945, #35332f 22%, #2c2a27 78%, #232120); box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.12), inset 2px 2px 2px rgb(255 255 255 / 0.13), inset -3px -4px 6px rgb(0 0 0 / 0.4); }
    .back { inset: 0; transform: translateZ(-12px); border-radius: 18px 18px 26px 26px; background: #191816; }
    .shadow { inset: 10px 4px -6px; transform: translate3d(8px, 14px, -40px); border-radius: 30px; box-shadow: 0 0 34px 12px rgb(0 0 0 / 0.6); background: rgb(0 0 0 / 0.5); transition: transform 300ms var(--ease-out), opacity 300ms; }
    .held .shadow { transform: translate3d(26px, 44px, -90px); opacity: 0.75; }
    .edge { background: linear-gradient(#3c3a36, #1f1d1b); }
    .left, .right { top: 14px; bottom: 20px; width: var(--deep); }
    .left { left: -12px; transform: rotateY(-90deg); background: linear-gradient(90deg, #1b1a18, #55524c); }
    .right { right: -12px; transform: rotateY(90deg); background: linear-gradient(90deg, #211f1d, #141312); }
    .top, .bottom { left: 14px; right: 14px; height: var(--deep); }
    .top { top: -12px; transform: rotateX(90deg); }
    .bottom { bottom: -12px; transform: rotateX(-90deg); }
    /* The infrared eye, which blinks with every press. */
    .top i { position: absolute; inset: 6px 48px; border-radius: 4px; background: #3a0d08; }

    /* Lying still it is one flat sheet: seven layers in space would slow every frame of the picture behind it. */
    :host(:not(.held)) .body { transform-style: flat; }
    :host(:not(.held)) .body > :not(.face, .pick) { display: none; }
    :host(:not(.held)) .face { box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.12), inset 2px 2px 2px rgb(255 255 255 / 0.13), -5px 3px 0 #1c1a18, -9px 12px 22px rgb(0 0 0 / 0.65); }

    .row, .keys, .rockers { display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px; justify-items: center; }
    .keys { row-gap: 25px; padding-bottom: 12px; }
    .rockers { align-items: center; }
    /* Soft rubber in a cut-out: it sinks when pressed. */
    .rubber { position: relative; display: grid; place-items: center; width: 40px; height: 37px; border-radius: 9px; background: linear-gradient(#77736b, #5b5851); box-shadow: 0 0 0 2px #171614, 0 3px 0 2px #100f0e, inset 0 1px 1px rgb(255 255 255 / 0.32); color: #f6efe1; transition: transform 70ms, box-shadow 70ms, background 120ms; }
    .rubber:hover { background: linear-gradient(#868279, #67635c); }
    .rubber:active, .rubber[aria-pressed="true"] { transform: translateY(2px); box-shadow: 0 0 0 2px #171614, 0 1px 0 2px #100f0e, inset 0 2px 3px rgb(0 0 0 / 0.4); }
    .rubber[aria-pressed="true"], .lit { color: #ffb48f; background: linear-gradient(#5d5148, #4d443d); }
    .rubber b { font-family: var(--font-display); font-size: 1.125rem; font-weight: 800; line-height: 1; }
    .rubber app-icon { font-size: 0.875rem; }
    .keys small { position: absolute; top: calc(100% + 6px); left: 50%; translate: -50% 0; font-size: 0.6875rem; font-weight: 600; line-height: 1; color: #cfc8b9; pointer-events: none; }
    .power { width: 32px; height: 32px; border-radius: 50%; background: radial-gradient(circle at 36% 30%, #ff9b72, var(--ember) 40%, #b7350a); }
    .power:hover { background: radial-gradient(circle at 36% 30%, #ffb698, #ff7340 40%, #c9400f); }
    .fist { width: 15px; height: 15px; border: 3px double currentColor; border-radius: 50%; }
    .rocker { display: grid; justify-items: center; border-radius: 11px; background: linear-gradient(#77736b, #55524b); box-shadow: 0 0 0 2px #171614, 0 3px 0 2px #100f0e, inset 0 1px 1px rgb(255 255 255 / 0.32); }
    .rocker .rubber { height: 45px; background: none; box-shadow: none; }
    .rocker .rubber:active { transform: scale(0.88); }
    .rocker .rubber:hover { background: rgb(255 255 255 / 0.12); }
    .rocker small { font-size: 0.6875rem; font-weight: 750; line-height: 1; color: #f6efe1; }
    .up { width: 11px; height: 9px; background: currentColor; clip-path: polygon(50% 0, 100% 100%, 0 100%); }
    .rocker .rubber:last-child .up { rotate: 180deg; }
    .switches { display: grid; gap: 20px; }
    app-logo { align-self: center; margin-top: auto; font-size: 0.875rem; opacity: 0.85; }
    .pick { inset: 0; transform: translateZ(13px); border-radius: 18px; }
    :host-context(.lamp-on) .face { filter: brightness(1.25); }
  `,
})
export class HandRemote implements OnDestroy {
  readonly state = inject(CrtState);
  readonly link = inject(RemoteLink);
  readonly channels = CHANNELS;
  readonly carried = signal(false);

  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  private readonly led = viewChild.required<ElementRef<HTMLElement>>('led');
  private readonly first = viewChild.required<ElementRef<HTMLElement>>('first');
  private readonly pick = viewChild<ElementRef<HTMLElement>>('pick');

  private pose: Pose = [0, 0, 0, 0, 0, 1];
  private speed: Pose = [0, 0, 0, 0, 0, 0];
  private goal: Pose = [0, 0, 0, 0, 0, 1];
  /** Where the visitor left it, as a share of the window, so that it survives a resize. */
  private place: [number, number] | null = null;
  private tilt: [number, number] = [0, 0];
  private grip: {x: number; y: number; fromX: number; fromY: number; moved: boolean} | null = null;
  private frame = 0;
  private last = 0;
  private winding = false;
  private ready = false;

  constructor() {
    afterNextRender(() => {
      this.settle(true);
      this.ready = true;
      this.pose[1] += 220;
      this.wake();
    });
    effect(() => {
      const held = this.link.held();
      if (!this.ready) return;
      untracked(() => this.settle());
      const inside = this.body().nativeElement.contains(document.activeElement);
      if (held) this.body().nativeElement.style.visibility = 'visible';
      setTimeout(() => {
        if (held) this.first().nativeElement.focus({preventScroll: true});
        else if (inside) (this.waits() ? this.pick()?.nativeElement : document.querySelector<HTMLElement>('.remote-key'))?.focus({preventScroll: true});
      });
    });
    effect(() => {
      if (this.link.signals() && this.ready) this.blink();
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
  }

  press(command: Command): void {
    this.link.press(command);
  }

  step(by: 1 | -1): void {
    const index = CHANNELS.findIndex((channel) => channel.id === this.state.activeChannelId());
    this.press(CHANNELS[(index + by + CHANNELS.length) % CHANNELS.length].id);
  }

  wind(command: 'rewind' | 'forward'): void {
    this.winding = true;
    this.press(command);
  }

  stop(): void {
    if (!this.winding) return;
    this.winding = false;
    this.press('play');
  }

  grab(event: PointerEvent): void {
    if (event.button !== 0 || !this.link.held() || (event.target as HTMLElement).closest('button')) return;
    this.body().nativeElement.setPointerCapture(event.pointerId);
    this.grip = {x: event.clientX, y: event.clientY, fromX: this.goal[0], fromY: this.goal[1], moved: false};
    this.carried.set(true);
  }

  carry(event: PointerEvent): void {
    if (!this.grip) return;
    const {x, y, fromX, fromY} = this.grip;
    this.grip.moved = true;
    this.goal[0] = fromX + event.clientX - x;
    this.goal[1] = fromY + event.clientY - y;
    this.wake();
  }

  letGo(): void {
    if (!this.grip) return;
    const {moved} = this.grip;
    this.grip = null;
    this.carried.set(false);
    if (!moved) return;
    // Pushed off the lower edge, it goes back to its corner.
    if (this.goal[1] > innerHeight - 40) {
      this.place = null;
      this.link.putAway();
      return;
    }
    this.place = [this.goal[0] / innerWidth, this.goal[1] / innerHeight];
    this.settle();
  }

  /** In the hand, the front of the remote turns a little towards the pointer. */
  lean(event: PointerEvent): void {
    if (!this.link.held() || this.grip || event.pointerType === 'touch' || this.state.reducedMotion() || this.state.gameOn()) return;
    this.tilt = [clamp((this.goal[1] - event.clientY) / 60, 9), clamp((event.clientX - this.goal[0]) / 60, 13)];
    this.goal[2] = this.tilt[0];
    this.goal[3] = this.tilt[1];
    this.wake();
  }

  /** Beside the set there is only sometimes room on the desk. */
  private waits(): boolean {
    const set = Math.min(innerWidth - 64, 1240, innerHeight * 1.68);
    return innerWidth > 1023 && (innerWidth - set) / 2 >= 96;
  }

  settle(atOnce = false): void {
    const {innerWidth: width, innerHeight: height} = window;
    if (this.link.held()) {
      const size = Math.min(1, (height - 32) / (HEIGHT + 20));
      const [x, y] = this.place ?? [width > 1023 ? 0.84 : 0.5, 0.52];
      const keep = (value: number, half: number, max: number) => Math.max(half, Math.min(max - half, value));
      this.goal = [keep(x * width, (WIDTH / 2) * size, width), keep(y * height, HEIGHT * 0.42 * size, height + HEIGHT * 0.2), ...this.tilt, -5, size];
    } else {
      const lean = 5 + Math.max(0, Math.min(9, (width - 1440) / 40));
      this.goal = [width - 46 - lean * 0.8, height + HEIGHT * 0.4 - (this.waits() ? 104 : -80), 16, 0, -lean, 0.8];
    }
    if (atOnce || this.state.reducedMotion()) {
      this.pose = [...this.goal];
      this.speed = [0, 0, 0, 0, 0, 0];
    }
    this.wake();
  }

  private blink(): void {
    this.led().nativeElement.animate?.([{background: '#ff6a4a', boxShadow: '0 0 14px 4px #ff5c1f'}, {background: '#3a0d08', boxShadow: 'none'}], {duration: 260, easing: 'ease-out'});
  }

  private wake(): void {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame((now) => this.move(now));
  }

  /** One spring for each value. The swing comes from the sideways and upward speed. */
  private move(now: number): void {
    const elapsed = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    // Small steps: on a slow device one long step would overshoot and throw the remote out of the room.
    const steps = Math.ceil(elapsed / 0.008);
    const seconds = elapsed / steps;
    this.last = now;
    const {pose, speed, goal} = this;
    const still = this.state.reducedMotion();
    let busy = !!this.grip;
    for (let i = 0; i < 6; i++) {
      const swing = still ? 0 : i === 4 ? clamp(speed[0] / 90, 16) : i === 2 ? clamp(-speed[1] / 110, 14) : i === 3 ? clamp(speed[0] / 120, 14) : 0;
      const [pull, drag] = i < 2 && this.grip ? [900, 58] : i < 2 ? [150, 23] : [120, 15];
      for (let step = 0; step < steps; step++) {
        speed[i] += ((goal[i] + swing - pose[i]) * pull - speed[i] * drag) * seconds;
        pose[i] += speed[i] * seconds;
      }
      const fine = i === 5 ? 0.0005 : 0.02;
      if (Math.abs(goal[i] - pose[i]) > fine || Math.abs(speed[i]) > fine * 10) busy = true;
    }
    if (still) pose.splice(0, 6, ...goal);
    const [x, y, rx, ry, rz, size] = pose;
    const {style} = this.body().nativeElement;
    style.transform = `translate3d(${(x - WIDTH / 2).toFixed(2)}px, ${(y - HEIGHT / 2).toFixed(2)}px, 0) rotateZ(${rz.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${size.toFixed(4)})`;
    style.visibility = this.link.held() || this.waits() || y < innerHeight + HEIGHT / 2 ? 'visible' : 'hidden';
    this.frame = busy && !(still && !this.grip) ? requestAnimationFrame((next) => this.move(next)) : 0;
  }
}
