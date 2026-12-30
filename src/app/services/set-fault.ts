import {isPlatformBrowser} from '@angular/common';
import {Injectable, PLATFORM_ID, inject, signal} from '@angular/core';
import {GAME} from '../data/projects';
import {CrtState} from './crt-state';
import {Reception} from './reception';
import {SoundFx} from './sound-fx';
import {TapeWind} from './tape-wind';

const FIRST_FAULT = 45_000;
const HEALS_AFTER = 9_000;

/** Now and then the picture slips. An old set answers to a good knock. */
@Injectable({providedIn: 'root'})
export class SetFault {
  private readonly state = inject(CrtState);
  private readonly sfx = inject(SoundFx);
  private readonly reception = inject(Reception);
  private readonly wind = inject(TapeWind);
  readonly slipping = signal(false);
  /** Counts knocks, so the cabinet can jump on each one. */
  readonly knocks = signal(0);

  private next: ReturnType<typeof setTimeout> | undefined;
  private heal: ReturnType<typeof setTimeout> | undefined;
  private recent: number[] = [];

  constructor() {
    if (isPlatformBrowser(inject(PLATFORM_ID))) this.schedule(FIRST_FAULT);
  }

  knock(): void {
    this.sfx.playKnock(this.state.muted());
    this.knocks.update((count) => count + 1);
    this.state.pulseAudio(0.7, 200);

    if (this.slipping()) {
      this.recover();
      this.state.showOsd(this.state.copy.osd.fixed, '', 1100);
      return;
    }
    // Three hard knocks in a row are more than a healthy set can take.
    const now = Date.now();
    this.recent = [...this.recent.filter((at) => now - at < 1200), now];
    if (this.recent.length >= 3) this.slip();
  }

  private slip(): void {
    this.recent = [];
    if (!this.state.poweredOn() || this.state.reducedMotion()) return;
    const {osd} = this.state.copy;
    this.slipping.set(true);
    this.sfx.playChannelStatic(this.state.muted());
    this.state.showOsd(osd.knock, osd.knockWhere, 4000);
    // Nobody is locked out of the page: left alone, the picture comes back by itself.
    clearTimeout(this.heal);
    this.heal = setTimeout(() => this.recover(), HEALS_AFTER);
  }

  private recover(): void {
    clearTimeout(this.heal);
    this.slipping.set(false);
    this.schedule(100_000 + Math.random() * 80_000);
  }

  private schedule(delay: number): void {
    clearTimeout(this.next);
    this.next = setTimeout(() => {
      if (this.idle()) this.slip();
      else this.schedule(20_000);
    }, delay);
  }

  /** Never while somebody is playing, typing, winding, tuning or reading the help. */
  private idle(): boolean {
    const {state} = this;
    const typing = /^(input|textarea|select)$/i.test(document.activeElement?.tagName ?? '');
    return (
      !typing &&
      !document.hidden &&
      state.poweredOn() &&
      state.ambientLoop() &&
      !document.querySelector('[role="dialog"]') &&
      !state.testCardActive() &&
      !state.deckOpen() &&
      state.tapeId() !== GAME.id &&
      !this.wind.direction() &&
      this.reception.angle() === 0
    );
  }
}
