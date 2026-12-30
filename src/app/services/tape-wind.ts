import {Injectable, inject, signal} from '@angular/core';
import {CrtState} from './crt-state';
import {SoundFx} from './sound-fx';

/** Fast wind. While a wind key is held, the picture runs through the open project. */
@Injectable({providedIn: 'root'})
export class TapeWind {
  private readonly state = inject(CrtState);
  private readonly sfx = inject(SoundFx);
  /** -1 rewinds, 1 winds forward, 0 plays. */
  readonly direction = signal<-1 | 0 | 1>(0);
  private frame = 0;

  start(direction: -1 | 1): void {
    const screen = document.getElementById('screen');
    if (!screen || !this.state.tapeId() || !this.state.poweredOn() || this.state.helpOpen()) return;
    cancelAnimationFrame(this.frame);
    this.direction.set(direction);
    this.sfx.setWhirr(!this.state.muted());
    const {osd} = this.state.copy;
    this.state.showOsd(direction < 0 ? osd.rewind : osd.forward, '', 60_000);

    // The motor needs a moment to reach full speed.
    let speed = 200;
    let last = performance.now();
    let top = screen.scrollTop;
    const run = (now: number) => {
      const seconds = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      speed = Math.min(1500, speed + 1700 * seconds);
      const end = screen.scrollHeight - screen.clientHeight;
      top = Math.max(0, Math.min(end, top + direction * speed * seconds));
      screen.scrollTop = top;
      if (!this.state.tapeId() || !this.state.poweredOn() || top === (direction < 0 ? 0 : end)) {
        this.sfx.playTapeClunk(this.state.muted());
        this.stop();
        return;
      }
      this.frame = requestAnimationFrame(run);
    };
    this.frame = requestAnimationFrame(run);
  }

  stop(): void {
    if (!this.direction()) return;
    cancelAnimationFrame(this.frame);
    this.direction.set(0);
    this.sfx.setWhirr(false);
    this.state.showOsd(this.state.tapeId() ? this.state.copy.osd.play : '', '', this.state.tapeId() ? 900 : 0);
  }
}
