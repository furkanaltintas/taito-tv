import {isPlatformBrowser} from '@angular/common';
import {Injectable, PLATFORM_ID, computed, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {COPY, Copy} from '../data/copy';
import {TAPES} from '../data/projects';
import {CHANNELS, ChannelId, ChannelMeta, DISPLAY_MODES, DisplayMode} from '../data/channels';
import {Language} from './language';
import {PageMeta} from './page-meta';
import {SoundFx} from './sound-fx';

export type LightingMode = 'night' | 'studio';

@Injectable({providedIn: 'root'})
export class CrtState {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  private readonly sfx = inject(SoundFx);
  private readonly language = inject(Language);
  private readonly pageMeta = inject(PageMeta);

  private switchTimer: ReturnType<typeof setTimeout> | null = null;
  private degaussTimer: ReturnType<typeof setTimeout> | null = null;
  private beamTimer: ReturnType<typeof setTimeout> | null = null;
  private osdTimer: ReturnType<typeof setTimeout> | null = null;
  private pulseTimer: ReturnType<typeof setTimeout> | null = null;
  private path = '/';
  hasNavigated = false;

  readonly activeChannelId = signal<ChannelId>('home');
  readonly switching = signal(false);
  /** True when the address matches no page. */
  readonly lost = signal(false);
  /** The project the address asks for. */
  readonly projectId = signal<string | null>(null);
  /** The tape actually in the deck, and so on screen. TapeScene brings it in line with projectId. */
  readonly tapeId = signal<string | null>(null);
  readonly deckOpen = signal(false);
  readonly poweredOn = signal(true);
  readonly powerTransition = signal<'idle' | 'off' | 'on'>('idle');
  readonly displayMode = signal<DisplayMode>('classic');
  readonly brightness = signal(100);
  readonly muted = signal(true);
  readonly ambientLoop = signal(true);
  readonly degaussing = signal(false);
  readonly reducedMotion = signal(false);
  readonly announcement = signal('');

  // New immersive studio features
  readonly lang = this.language.current.asReadonly();
  readonly lightingMode = signal<LightingMode>('night');
  readonly testCardActive = signal(false);
  readonly helpOpen = signal(false);
  readonly audioEnergy = signal(0);

  // Transient classic CRT On-Screen Display (OSD)
  readonly osdText = signal('');
  readonly osdSubtext = signal('');
  readonly osdVisible = signal(false);

  // Subtle normalized pointer coordinates for glass & wall parallax (-1 to 1)
  readonly pointerX = signal(0);
  readonly pointerY = signal(0);
  /** A game is on: the room holds still, so every frame goes to the picture. */
  readonly gameOn = signal(false);

  readonly t = computed<Copy>(() => COPY[this.lang()]);

  readonly activeChannel = computed<ChannelMeta>(
    () => CHANNELS.find((ch) => ch.id === this.activeChannelId()) ?? CHANNELS[0],
  );

  readonly displayModeMeta = computed(
    () => DISPLAY_MODES.find((m) => m.id === this.displayMode()) ?? DISPLAY_MODES[1],
  );

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion.set(mq.matches);
      mq.addEventListener('change', (ev) => {
        this.reducedMotion.set(ev.matches);
      });
    }
  }

  pulseAudio(energy = 1, durationMs = 240): void {
    this.audioEnergy.set(Math.max(0, Math.min(1, energy)));
    if (this.pulseTimer) clearTimeout(this.pulseTimer);
    this.pulseTimer = setTimeout(() => {
      this.audioEnergy.set(0);
    }, durationMs);
  }

  toggleLang(): void {
    const next = this.lang() === 'en' ? 'tr' : 'en';
    this.language.set(next);
    this.updateMeta();
    this.sfx.playDialClick(this.muted());
    this.pulseAudio(0.45, 160);
    this.announcement.set(next === 'tr' ? 'Dil Türkçe olarak değiştirildi' : 'Language set to English');
  }

  toggleLighting(): void {
    const next: LightingMode = this.lightingMode() === 'night' ? 'studio' : 'night';
    this.lightingMode.set(next);
    this.sfx.playDialClick(this.muted());
    const {osd} = this.t();
    this.showOsd(osd.light, next === 'studio' ? osd.on : osd.off, 1200);
  }

  toggleTestCard(): void {
    if (!this.poweredOn()) {
      this.togglePower();
    }
    this.helpOpen.set(false);
    const next = !this.testCardActive();
    this.testCardActive.set(next);
    this.sfx.playChannelStatic(this.muted());
    this.pulseAudio(0.55, 220);
    if (next) {
      this.showOsd('CH 0', this.t().tv.testCard, 1500);
    } else {
      this.showStation();
    }
    this.burstStatic();
  }

  toggleHelp(): void {
    if (!this.poweredOn()) return;
    this.helpOpen.update((v) => !v);
    this.sfx.playDialClick(this.muted());
  }

  showOsd(text: string, subtext = '', durationMs = 1500): void {
    this.osdText.set(text);
    this.osdSubtext.set(subtext);
    this.osdVisible.set(true);
    if (this.osdTimer) {
      clearTimeout(this.osdTimer);
    }
    this.osdTimer = setTimeout(() => {
      this.osdVisible.set(false);
    }, durationMs);
  }

  setPointer(x: number, y: number): void {
    this.pointerX.set(Math.max(-1, Math.min(1, x)));
    this.pointerY.set(Math.max(-1, Math.min(1, y)));
  }

  /** The address bar is the source of truth: every channel change arrives through here. */
  syncFromUrl(url: string, isFirst: boolean): void {
    const path = url.split(/[?#]/)[0];
    const [section, slug, ...rest] = path.split('/').filter(Boolean);
    const channel = CHANNELS.find((ch) => ch.route === `/${section ?? ''}`);
    const project = slug ? TAPES.find((item) => item.id === slug) : null;
    const found = !!channel && rest.length === 0 && (!slug || (channel.id === 'work' && !!project));
    const channelId = found ? channel.id : this.activeChannelId();
    const changed = found === this.lost() || channelId !== this.activeChannelId();

    this.lost.set(!found);
    this.activeChannelId.set(channelId);
    this.projectId.set(found && project ? project.id : null);
    if (isFirst) this.tapeId.set(this.projectId());
    this.path = path;
    this.updateMeta();

    if (isFirst) return;
    this.hasNavigated = true;
    if (!this.poweredOn()) this.togglePower();
    this.helpOpen.set(false);
    this.testCardActive.set(false);
    this.sfx.playDialClick(this.muted());
    this.pulseAudio(0.65, 220);
    this.announcement.set(this.pageTitle());
    if (changed) {
      this.showStation();
      this.burstStatic();
    }
  }

  /** Reduced motion and the deck's own motion switch both turn the cassette scenes off. */
  tapeScenes(): boolean {
    return !this.reducedMotion() && this.ambientLoop();
  }

  setTape(id: string | null): void {
    if (id === this.tapeId()) return;
    this.tapeId.set(id);
    if (this.activeChannelId() !== 'work' || this.lost()) return;
    const project = TAPES.find((item) => item.id === id);
    if (project) {
      this.showOsd(this.t().osd.play, project.title, 1600);
      this.pulseAudio(0.8, 260);
    } else {
      this.showStation();
    }
    this.burstStatic();
  }

  private burstStatic(): void {
    if (this.reducedMotion()) return;
    this.sfx.playChannelStatic(this.muted());
    this.switching.set(true);
    if (this.switchTimer) clearTimeout(this.switchTimer);
    this.switchTimer = setTimeout(() => this.switching.set(false), 260);
  }

  private showStation(): void {
    if (this.lost()) {
      this.showOsd('CH --', this.t().osd.lost);
    } else {
      this.showOsd(`CH ${Number(this.activeChannel().number)}`, this.t().nav[this.activeChannelId()]);
    }
  }

  private pageTitle(): string {
    const t = this.t();
    if (this.lost()) return t.seo.lost[0];
    const project = TAPES.find((item) => item.id === this.projectId());
    return project ? project.title : t.seo[this.activeChannelId()][0];
  }

  private updateMeta(): void {
    const page = this.lost() ? 'lost' : this.activeChannelId();
    const project = TAPES.find((item) => item.id === this.projectId());
    const title = this.pageTitle();
    this.pageMeta.update({
      title: page === 'home' ? title : `${title} | Taito`,
      description: project ? project.summary[this.lang()] : this.t().seo[page][1],
      path: this.path,
      image: `/images/${project?.still ?? 'work-kinetik'}.jpg`,
      found: !this.lost(),
    });
  }

  selectChannel(id: ChannelId): void {
    const channel = CHANNELS.find((ch) => ch.id === id) ?? CHANNELS[0];
    if (!this.poweredOn()) this.togglePower();
    this.helpOpen.set(false);
    this.testCardActive.set(false);
    void this.router.navigateByUrl(channel.route);
  }

  stepChannel(delta: number): void {
    const idx = CHANNELS.findIndex((ch) => ch.id === this.activeChannelId());
    const nextIdx = (idx + delta + CHANNELS.length) % CHANNELS.length;
    this.selectChannel(CHANNELS[nextIdx].id);
  }

  cycleDisplayMode(): void {
    const idx = DISPLAY_MODES.findIndex((m) => m.id === this.displayMode());
    const next = DISPLAY_MODES[(idx + 1) % DISPLAY_MODES.length];
    this.displayMode.set(next.id);
    this.sfx.playDialClick(this.muted());
    this.pulseAudio(0.35, 140);
    const label = this.t().tv.pictureModes[next.id];
    this.announcement.set(`${this.t().osd.picture}: ${label}`);
    this.showOsd(this.t().osd.picture, label);
  }

  setBrightness(value: number): void {
    const clamped = Math.min(115, Math.max(60, Math.round(value)));
    this.brightness.set(clamped);
    this.showOsd(this.t().osd.brightness, `${clamped}%`, 950);
  }

  togglePower(): void {
    const nextOn = !this.poweredOn();
    this.sfx.playPowerToggle(nextOn, this.muted());
    this.pulseAudio(nextOn ? 0.85 : 0.4, 300);

    if (this.beamTimer) {
      clearTimeout(this.beamTimer);
    }

    if (this.reducedMotion()) {
      this.poweredOn.set(nextOn);
      this.powerTransition.set('idle');
      this.announcement.set(`${this.t().tv.power}: ${nextOn ? this.t().osd.on : this.t().osd.off}`);
      if (nextOn) {
        this.showStation();
      }
      return;
    }

    if (!nextOn) {
      this.powerTransition.set('off');
      this.osdVisible.set(false);
      this.helpOpen.set(false);
      this.announcement.set(`${this.t().tv.power}: ${this.t().osd.off}`);
      this.beamTimer = setTimeout(() => {
        this.poweredOn.set(false);
        this.powerTransition.set('idle');
      }, 420);
    } else {
      this.poweredOn.set(true);
      this.powerTransition.set('on');
      this.announcement.set(`${this.t().tv.power}: ${this.t().osd.on}`);
      this.showStation();
      this.beamTimer = setTimeout(() => {
        this.powerTransition.set('idle');
      }, 480);
    }
  }

  triggerDegauss(): void {
    if (!this.poweredOn() || this.degaussing()) {
      return;
    }
    this.sfx.playDegauss(this.muted());
    this.pulseAudio(0.95, 420);
    this.degaussing.set(true);
    this.announcement.set(this.t().osd.degauss);
    if (this.degaussTimer) {
      clearTimeout(this.degaussTimer);
    }
    this.degaussTimer = setTimeout(() => {
      this.degaussing.set(false);
    }, 600);
  }

  toggleMute(): void {
    const nextMuted = !this.muted();
    this.muted.set(nextMuted);
    if (!nextMuted) {
      this.sfx.playDialClick(false);
      this.pulseAudio(0.5, 180);
    }
    const {osd} = this.t();
    this.announcement.set(`${osd.sound}: ${nextMuted ? osd.off : osd.on}`);
    this.showOsd(osd.sound, nextMuted ? osd.off : osd.on, 1100);
  }

  toggleAmbientLoop(): void {
    this.ambientLoop.update((v) => !v);
    const {osd} = this.t();
    this.showOsd(osd.motion, this.ambientLoop() ? osd.on : osd.off, 1100);
    this.sfx.playDialClick(this.muted());
    this.pulseAudio(0.35, 140);
  }

  closeProject(): void {
    void this.router.navigate(['/work']);
  }
}
