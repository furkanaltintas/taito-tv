import {ChangeDetectionStrategy, Component, OnDestroy, afterNextRender, computed, effect, inject, input, signal} from '@angular/core';
import {CHANNELS} from '../../data/channels';
import {COPY} from '../../data/copy';
import {TAPES} from '../../data/projects';
import {Command, RemoteState} from '../../data/remote';
import {Language} from '../../services/language';
import {PageMeta} from '../../services/page-meta';
import {RemoteLink} from '../../services/remote-link';
import {Icon} from '../icon/icon';
import {Logo} from '../logo/logo';

/** The remote. With a code it talks to a television elsewhere, without one to the set on this page. */
@Component({
  selector: 'app-remote-pad',
  imports: [Icon, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'(contextmenu)': '$event.preventDefault()', '[class.here]': '!code()'},
  template: `
    <section class="remote" [class.waiting]="status() !== 'on'" [attr.aria-label]="t().remote.name">
      <header>
        @if (code()) {
          <app-logo />
        } @else {
          <button type="button" class="key" (click)="link.padOpen.set(false)" [attr.aria-label]="t().remote.close"><app-icon name="close" /></button>
        }
        <button type="button" class="key power" (click)="press('power')" [attr.aria-label]="shown()?.on === false ? t().tv.powerOn : t().tv.powerOff"><i [class.on]="shown()?.on"></i></button>
      </header>

      <p class="window" role="status">
        @if (status() === 'on' && shown(); as tv) {
          @if (tv.on) {
            <b>{{ t().tv.channel }} {{ number() }}</b><span>{{ tape() ?? t().nav[tv.channel] }}</span>
          } @else { <b>{{ t().remote.off }}</b> }
        } @else if (status() === 'gone') { <b>{{ t().remote.goneTitle }}</b> } @else { <b>{{ t().remote.connecting }}</b> }
      </p>

      @if (status() === 'gone') {
        <p class="gone">{{ t().remote.goneBody }}</p>
      } @else {
        <div class="grid three">
          @for (channel of channels; track channel.id) {
            <button type="button" class="key tall" [class.lit]="shown()?.on && shown()?.channel === channel.id" (click)="press(channel.id)">
              <b>{{ +channel.number }}</b><span>{{ t().nav[channel.id] }}</span>
            </button>
          }
          <button type="button" class="key tall" (click)="press('knock')"><i class="fist"></i><span>{{ t().remote.knock }}</span></button>
        </div>
        <div class="grid four">
          <button type="button" class="key" (click)="press('prev')" [attr.aria-label]="t().deck.prev"><app-icon name="prev" /></button>
          <button type="button" class="key" (pointerdown)="hold('rewind')" (pointerup)="release()" (pointercancel)="release()" (pointerleave)="release()" [attr.aria-label]="t().deck.rewind"><app-icon name="rewind" /></button>
          <button type="button" class="key" (pointerdown)="hold('forward')" (pointerup)="release()" (pointercancel)="release()" (pointerleave)="release()" [attr.aria-label]="t().deck.forward"><app-icon name="forward" /></button>
          <button type="button" class="key" (click)="press('next')" [attr.aria-label]="t().deck.next"><app-icon name="next" /></button>
        </div>
        <div class="grid three">
          <button type="button" class="key" (click)="press('tape')"><app-icon [name]="shown()?.tape ? 'eject' : 'play'" />{{ shown()?.tape ? t().remote.tapeOut : t().remote.tapeIn }}</button>
          <button type="button" class="key" (click)="press('sound')" [attr.aria-pressed]="shown()?.muted === false"><app-icon [name]="shown()?.muted === false ? 'sound' : 'soundOff'" />{{ t().remote.sound }}</button>
          <button type="button" class="key" (click)="press('light')" [attr.aria-pressed]="shown()?.lit === true"><app-icon name="lamp" />{{ t().remote.light }}</button>
        </div>
      }
    </section>
  `,
  styles: `
    :host { display: grid; min-height: 100dvh; padding: 14px 14px max(14px, env(safe-area-inset-bottom)); background: var(--wall); user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
    /* Lying on the desk in front of the set, at a size a mouse can use. */
    :host(.here) { position: fixed; right: 20px; bottom: 20px; z-index: 25; width: 380px; min-height: 0; padding: 0; background: none; scale: min(0.74, calc((100dvh - 40px) / 700px)); transform-origin: 100% 100%; animation: lay 320ms var(--ease-out); }
    @keyframes lay { from { translate: 0 60%; opacity: 0; } }
    header .key:not(.power) { min-width: 60px; }
    .remote { display: flex; flex-direction: column; gap: 18px; width: 100%; max-width: 400px; margin: auto; padding: 20px; border-radius: 34px; background: linear-gradient(#2a2d2a, var(--plastic) 12%, var(--plastic-low)); box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.16), 0 24px 40px rgb(0 0 0 / 0.6); }
    header { display: flex; align-items: center; justify-content: space-between; }
    .power { width: 60px; height: 60px; border-radius: 50%; }
    .power i { width: 18px; height: 18px; border-radius: 50%; background: #6b3018; }
    .power i.on { background: var(--ember); }
    .window { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 12px; padding: 14px 16px; border-radius: 6px; background: #060606; box-shadow: inset 0 2px 5px #000, 0 1px 0 rgb(255 255 255 / 0.1); color: #f3dc8f; font-weight: 600; }
    .window b { font-family: var(--font-display); font-size: 1.375rem; font-weight: 700; }
    .gone { font-size: 1.125rem; }
    .grid { display: grid; gap: 10px; }
    .three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .four { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .three:has(.tall) { grid-auto-rows: clamp(84px, 15dvh, 124px); }
    .key { height: auto; min-height: 60px; font-size: 0.875rem; font-weight: 600; touch-action: manipulation; }
    .key app-icon { font-size: 1.125rem; }
    .tall { flex-direction: column; gap: 2px; font-size: 0.8125rem; color: var(--plate-muted); }
    .tall b { font-family: var(--font-display); font-size: 2rem; font-weight: 800; line-height: 1.1; color: var(--plate-text); }
    .lit b { color: var(--ember); }
    .lit { color: var(--plate-text); }
    .fist { width: 26px; height: 26px; margin: 4px; border: 5px double var(--plate-text); border-radius: 50%; }
    .waiting .grid, .waiting .power { opacity: 0.45; }
  `,
})
export class RemotePad implements OnDestroy {
  readonly code = input<string | null>(null);
  readonly link = inject(RemoteLink);
  private readonly language = inject(Language);
  readonly t = computed(() => COPY[this.language.current()]);
  readonly channels = CHANNELS;
  readonly shown = signal<RemoteState | null>(null);
  readonly status = signal<'connecting' | 'on' | 'gone'>('connecting');
  readonly number = computed(() => Number(CHANNELS.find((item) => item.id === this.shown()?.channel)?.number));
  readonly tape = computed(() => TAPES.find((item) => item.id === this.shown()?.tape)?.title ?? null);
  private events: EventSource | null = null;
  private holding = false;

  constructor() {
    const {remote} = this.t();
    const meta = inject(PageMeta);
    effect(() => {
      if (this.code()) return;
      this.shown.set(this.link.shown());
      this.status.set('on');
    });
    afterNextRender(() => {
      if (!this.code()) return;
      meta.update({title: `${remote.name} | Taito`, description: remote.body, path: '/', image: '/images/work-kinetik.jpg', found: false});
      this.connect();
    });
  }

  ngOnDestroy(): void {
    this.events?.close();
  }

  press(command: Command): void {
    if (this.status() === 'gone') return;
    navigator.vibrate?.(12);
    if (!this.code()) {
      this.link.press(command);
      return;
    }
    void fetch(`/api/remote/${this.code()}/press`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({command}),
    })
      .then((answer) => {
        if (answer.status === 404) this.status.set('gone');
      })
      .catch(() => this.status.set('connecting'));
  }

  hold(command: 'rewind' | 'forward'): void {
    this.holding = true;
    this.press(command);
  }

  release(): void {
    if (!this.holding) return;
    this.holding = false;
    this.press('play');
  }

  private connect(): void {
    const events = new EventSource(`/api/remote/${this.code()}/phone`);
    this.events = events;
    events.addEventListener('state', (event) => {
      this.shown.set(JSON.parse(event.data));
      this.status.set('on');
    });
    events.addEventListener('gone', () => {
      events.close();
      this.status.set('gone');
    });
    events.onerror = () => this.status.set(events.readyState === EventSource.CLOSED ? 'gone' : 'connecting');
  }
}
