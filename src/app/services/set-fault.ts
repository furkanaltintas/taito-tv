import {Injectable, inject, signal} from '@angular/core';
import {CrtState} from './crt-state';
import {SoundFx} from './sound-fx';

/** An old set answers to a good knock. */
@Injectable({providedIn: 'root'})
export class SetFault {
  private readonly state = inject(CrtState);
  private readonly sfx = inject(SoundFx);
  /** Counts knocks, so the cabinet can jump on each one. */
  readonly knocks = signal(0);

  knock(): void {
    this.sfx.playKnock(this.state.muted());
    this.knocks.update((count) => count + 1);
    this.state.pulseAudio(0.7, 200);
  }
}
