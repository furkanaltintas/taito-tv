import {Injectable, computed, effect, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {TAPES} from '../data/projects';
import {Command, RemoteState} from '../data/remote';
import {CrtState} from './crt-state';
import {SetFault} from './set-fault';
import {TapeWind} from './tape-wind';

/** The television's end of the phone remote: shows a code, then does what the phone says. */
@Injectable({providedIn: 'root'})
export class RemoteLink {
  private readonly state = inject(CrtState);
  private readonly wind = inject(TapeWind);
  private readonly fault = inject(SetFault);
  private readonly router = inject(Router);

  readonly panelOpen = signal(false);
  readonly status = signal<'off' | 'opening' | 'ready' | 'failed'>('off');
  readonly phones = signal(0);
  readonly address = signal('');
  /** Whether the remote on the desk is in the visitor's hand. */
  readonly held = signal(false);
  /** Counts the presses, so the lamps on both ends can blink. */
  readonly signals = signal(0);

  private session: {code: string; secret: string} | null = null;
  private events: EventSource | null = null;
  private letGo: ReturnType<typeof setTimeout> | undefined;

  readonly shown = computed<RemoteState>(() => ({
    channel: this.state.activeChannelId(),
    tape: this.state.projectId(),
    on: this.state.poweredOn(),
    muted: this.state.muted(),
    lit: this.state.lightingMode() === 'studio',
  }));

  constructor() {
    effect(() => {
      const shown = this.shown();
      if (this.phones() && this.session) void this.tell(shown);
    });
  }

  togglePanel(): void {
    if (!this.panelOpen() && !this.state.poweredOn()) this.state.togglePower();
    if (this.state.helpOpen()) this.state.toggleHelp();
    this.panelOpen.update((open) => !open);
    if (this.panelOpen() && (this.status() === 'off' || this.status() === 'failed')) void this.open();
  }

  pickUp(): void {
    this.panelOpen.set(false);
    this.held.set(true);
  }

  putAway(): void {
    this.held.set(false);
  }

  async open(): Promise<void> {
    this.status.set('opening');
    try {
      const answer = await fetch('/api/remote', {method: 'POST'});
      if (!answer.ok) throw new Error(`Remote relay answered ${answer.status}`);
      const {lan, ...session} = (await answer.json()) as {code: string; secret: string; lan?: string};
      this.session = session;
      const port = location.port && `:${location.port}`;
      const origin = lan ? `${location.protocol}//${lan}${port}` : location.origin;
      this.address.set(`${origin}/remote/${session.code}`);
      this.listen(this.session);
      this.status.set('ready');
    } catch {
      this.status.set('failed');
    }
  }

  private listen({code, secret}: {code: string; secret: string}): void {
    this.events?.close();
    const events = new EventSource(`/api/remote/${code}/tv?secret=${secret}`);
    this.events = events;
    events.addEventListener('phones', (event) => this.count(JSON.parse(event.data)));
    events.addEventListener('press', (event) => this.press(JSON.parse(event.data)));
    events.onerror = () => {
      // The browser reconnects by itself unless the server has forgotten this code.
      if (events.readyState !== EventSource.CLOSED) return;
      this.phones.set(0);
      this.session = null;
      this.status.set(this.panelOpen() ? 'failed' : 'off');
    };
  }

  private count(phones: number): void {
    const before = this.phones();
    this.phones.set(phones);
    const {remote} = this.state.copy;
    if (phones > before) {
      this.panelOpen.set(false);
      this.state.showOsd(remote.name, remote.connected, 2200);
      this.state.announcement.set(`${remote.name}: ${remote.connected}`);
    } else if (phones < before && phones === 0) {
      this.wind.stop();
      this.state.showOsd(remote.name, remote.lost, 2200);
    }
  }

  private async tell(shown: RemoteState): Promise<void> {
    const {code, secret} = this.session!;
    await fetch(`/api/remote/${code}/state`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'X-Remote-Secret': secret},
      body: JSON.stringify(shown),
    }).catch(() => undefined);
  }

  press(command: Command): void {
    const {state} = this;
    clearTimeout(this.letGo);
    this.signals.update((count) => count + 1);
    switch (command) {
      case 'power': return state.togglePower();
      case 'sound': return state.toggleMute();
      case 'light': return state.toggleLighting();
      case 'knock': return this.fault.knock();
      case 'play': return this.wind.stop();
      case 'prev': return this.changeTape(-1);
      case 'next': return this.changeTape(1);
      case 'tape': return state.projectId() ? state.closeProject() : this.changeTape(1);
      case 'rewind':
      case 'forward':
        this.wind.start(command === 'rewind' ? -1 : 1);
        // If the phone loses its connection mid-press, the tape must not run for ever.
        this.letGo = setTimeout(() => this.wind.stop(), 8000);
        return;
      default: return state.selectChannel(command);
    }
  }

  private changeTape(step: 1 | -1): void {
    const index = TAPES.findIndex((tape) => tape.id === this.state.projectId());
    const next = index < 0 ? 0 : (index + step + TAPES.length) % TAPES.length;
    void this.router.navigate(['/work', TAPES[next].id]);
  }
}
