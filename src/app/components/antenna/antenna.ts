import {ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, untracked, viewChild} from '@angular/core';
import {CrtState} from '../../services/crt-state';
import {MAX_ANGLE, Reception} from '../../services/reception';
import {SoundFx} from '../../services/sound-fx';

/** Rabbit ears on top of the set. Drag them, or focus them and use the arrow keys. */
@Component({
  selector: 'app-antenna',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #ears
      class="ears"
      role="slider"
      tabindex="0"
      [class.held]="held()"
      [style.transform]="'rotate(' + reception.angle() + 'deg)'"
      [attr.aria-label]="state.copy.antenna.label"
      [title]="state.copy.antenna.label"
      [attr.aria-valuemin]="-max"
      [attr.aria-valuemax]="max"
      [attr.aria-valuenow]="reception.angle()"
      [attr.aria-valuetext]="reading()"
      (pointerdown)="grab($event)"
      (pointermove)="drag($event)"
      (pointerup)="release()"
      (pointercancel)="release()"
      (keydown)="onKey($event)"
    >
      <i></i><i></i>
    </div>
    <div class="base" aria-hidden="true"></div>
  `,
  styles: `
    :host { --rod: 86px; position: absolute; bottom: 100%; left: 150px; width: 0; height: 0; }
    .ears { position: absolute; left: 0; bottom: 4px; width: 0; height: 0; cursor: grab; touch-action: none; outline: none; transition: transform 320ms var(--ease-dial); }
    .held { cursor: grabbing; transition: none; }
    /* A thin rod with a wide grip around it, so it can be caught with a thumb. */
    i { position: absolute; bottom: 0; left: -14px; width: 28px; height: var(--rod); transform-origin: 50% 100%; background: linear-gradient(90deg, #6d706b, #d8d6cc 45%, #5a5d58) 50% 100% / 3px calc(100% - 6px) no-repeat, radial-gradient(circle at 50% 5px, #e9e6da 0 2px, #8d8f88 5px, transparent 5.5px); }
    i:first-child { transform: rotate(-28deg); }
    i:last-child { transform: rotate(28deg); }
    .ears:hover i { filter: brightness(1.25); }
    .ears:focus-visible i { filter: drop-shadow(0 0 0 var(--bone)) drop-shadow(0 0 3px var(--bone)) brightness(1.3); }
    .base { position: absolute; bottom: -1px; left: -27px; width: 54px; height: 15px; border-radius: 14px 14px 2px 2px; background: linear-gradient(#3a3e3a, #1c1f1d); box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.18); }
    @media (max-width: 1023px) {
      :host { --rod: 38px; left: 50%; }
      .base { left: -18px; width: 36px; height: 8px; }
    }
  `,
})
export class Antenna {
  readonly state = inject(CrtState);
  readonly reception = inject(Reception);
  private readonly sfx = inject(SoundFx);
  private readonly ears = viewChild.required<ElementRef<HTMLElement>>('ears');
  readonly max = MAX_ANGLE;
  readonly held = signal(false);
  /** Angle between the hand and the antenna when it was caught, so it does not jump. */
  private slack = 0;

  readonly reading = computed(() => {
    const {antenna} = this.state.copy;
    if (this.reception.hiddenStation()) return antenna.hidden;
    return this.reception.snow() > 0 ? antenna.snowy : antenna.clear;
  });

  constructor() {
    // Every new page comes in clean.
    effect(() => {
      this.state.activeChannelId();
      this.state.projectId();
      untracked(() => this.reception.turn(0));
    });
    effect(() => {
      const audible = this.state.poweredOn() && !this.state.muted();
      this.sfx.setHiss(audible ? this.reception.snow() : 0);
    });
  }

  grab(event: PointerEvent): void {
    event.preventDefault();
    const el = this.ears().nativeElement;
    el.setPointerCapture(event.pointerId);
    el.focus({preventScroll: true});
    this.slack = this.reception.angle() - this.bearing(event);
    this.held.set(true);
  }

  drag(event: PointerEvent): void {
    if (this.held()) this.reception.turn(this.bearing(event) + this.slack);
  }

  release(): void {
    if (!this.held()) return;
    this.held.set(false);
    this.reception.settle();
  }

  onKey(event: KeyboardEvent): void {
    const step = {ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2}[event.key];
    if (!step && event.key !== 'Home') return;
    // The arrows would also change the channel.
    event.preventDefault();
    event.stopPropagation();
    this.reception.turn(step ? this.reception.angle() + step : 0);
  }

  /** Degrees from upright, seen from the foot of the antenna. */
  private bearing(event: PointerEvent): number {
    const foot = this.ears().nativeElement.parentElement!.getBoundingClientRect();
    return (Math.atan2(event.clientX - foot.left, foot.bottom - event.clientY) * 180) / Math.PI;
  }
}
