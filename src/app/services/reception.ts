import {Injectable, computed, signal} from '@angular/core';

/** Where the hidden station comes in, in degrees to the right of upright. */
export const HIDDEN_ANGLE = 38;
export const MAX_ANGLE = 50;

/** What the antenna picks up. Upright is always clear, so nobody has to tune in to read the site. */
@Injectable({providedIn: 'root'})
export class Reception {
  readonly angle = signal(0);

  /** 0 is a clean picture, 0.8 is mostly snow. */
  readonly snow = computed(() => {
    const off = Math.min(Math.abs(this.angle()), Math.abs(this.angle() - HIDDEN_ANGLE));
    return Math.max(0, Math.min(1, (off - 6) / 15)) * 0.8;
  });

  readonly hiddenStation = computed(() => Math.abs(this.angle() - HIDDEN_ANGLE) <= 4);

  turn(angle: number): void {
    this.angle.set(Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, Math.round(angle * 10) / 10)));
  }

  /** Settles into a station that is almost tuned in. */
  settle(): void {
    for (const station of [0, HIDDEN_ANGLE]) {
      if (Math.abs(this.angle() - station) <= 6) this.angle.set(station);
    }
  }
}
