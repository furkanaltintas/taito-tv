import {isPlatformBrowser} from '@angular/common';
import {Injectable, PLATFORM_ID, computed, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {Lang, UI_COPY, UiCopy} from '../data/i18n';
import {CHANNELS, CaseStudy, ChannelId, ChannelMeta, DISPLAY_MODES, DisplayMode} from '../data/studio-data';
import {SoundFx} from './sound-fx';

export type LightingMode = 'night' | 'studio';

@Injectable({providedIn: 'root'})
export class CrtState {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  private readonly sfx = inject(SoundFx);

  private switchTimer: ReturnType<typeof setTimeout> | null = null;
  private degaussTimer: ReturnType<typeof setTimeout> | null = null;
  private beamTimer: ReturnType<typeof setTimeout> | null = null;
  private osdTimer: ReturnType<typeof setTimeout> | null = null;
  private bootTimer: ReturnType<typeof setTimeout> | null = null;
  private pulseTimer: ReturnType<typeof setTimeout> | null = null;

  readonly activeChannelId = signal<ChannelId>('home');
  readonly switching = signal(false);
  readonly channelKey = signal(0);
  readonly poweredOn = signal(true);
  readonly powerTransition = signal<'idle' | 'off' | 'on'>('idle');
  readonly displayMode = signal<DisplayMode>('classic');
  readonly brightness = signal(94);
  readonly muted = signal(true);
  readonly ambientLoop = signal(true);
  readonly degaussing = signal(false);
  readonly reducedMotion = signal(false);
  readonly selectedProject = signal<CaseStudy | null>(null);
  readonly announcement = signal('');

  // New immersive studio features
  readonly lang = signal<Lang>('en');
  readonly lightingMode = signal<LightingMode>('night');
  readonly booting = signal(false);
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

  readonly copy = computed<UiCopy>(() => UI_COPY[this.lang()]);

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

  startBootSequence(): void {
    if (!isPlatformBrowser(this.platformId) || this.reducedMotion()) {
      return;
    }
    this.booting.set(true);
    if (this.bootTimer) clearTimeout(this.bootTimer);
    this.bootTimer = setTimeout(() => {
      this.finishBoot();
    }, 1150);
  }

  finishBoot(): void {
    if (!this.booting()) return;
    if (this.bootTimer) {
      clearTimeout(this.bootTimer);
      this.bootTimer = null;
    }
    this.booting.set(false);
    if (this.poweredOn()) {
      this.showOsd(`CH ${this.activeChannel().number}`, this.copy().nav[this.activeChannelId()], 1400);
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
    const next: Lang = this.lang() === 'en' ? 'tr' : 'en';
    this.lang.set(next);
    this.sfx.playDialClick(this.muted());
    this.pulseAudio(0.45, 160);
    this.showOsd(UI_COPY[next].osd.lang, next.toUpperCase(), 1100);
    this.announcement.set(next === 'tr' ? 'Dil Türkçe olarak değiştirildi' : 'Language set to English');
  }

  toggleLighting(): void {
    const next: LightingMode = this.lightingMode() === 'night' ? 'studio' : 'night';
    this.lightingMode.set(next);
    this.sfx.playDialClick(this.muted());
    const t = this.copy().osd;
    this.showOsd(t.lamp, next === 'studio' ? t.studio : t.night, 1200);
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
      this.showOsd('CH 00', this.copy().osd.testCard, 1500);
    } else {
      this.showOsd(`CH ${this.activeChannel().number}`, this.copy().nav[this.activeChannelId()], 1200);
    }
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

  syncChannelFromUrl(url: string): void {
    const clean = url.split('?')[0].split('#')[0];
    const match = CHANNELS.find((ch) => ch.route === clean);
    if (match && match.id !== this.activeChannelId()) {
      this.activeChannelId.set(match.id);
      this.channelKey.update((k) => k + 1);
    }
  }

  selectChannel(id: ChannelId, syncRouter = true): void {
    if (!this.poweredOn()) {
      this.togglePower();
    }
    this.helpOpen.set(false);
    this.testCardActive.set(false);
    this.booting.set(false);
    if (id === this.activeChannelId() && !this.selectedProject()) {
      return;
    }

    this.selectedProject.set(null);
    const meta = CHANNELS.find((ch) => ch.id === id) ?? CHANNELS[0];
    this.sfx.playDialClick(this.muted());
    this.pulseAudio(0.65, 220);

    if (this.reducedMotion()) {
      this.activeChannelId.set(id);
      this.channelKey.update((k) => k + 1);
      this.announcement.set(`Switched to Channel ${meta.number}, ${this.copy().nav[id]}`);
      this.showOsd(`CH ${meta.number}`, this.copy().nav[id]);
      if (syncRouter) {
        void this.router.navigateByUrl(meta.route);
      }
      return;
    }

    this.sfx.playChannelStatic(this.muted());
    this.switching.set(true);

    if (this.switchTimer) {
      clearTimeout(this.switchTimer);
    }

    this.switchTimer = setTimeout(() => {
      this.activeChannelId.set(id);
      this.channelKey.update((k) => k + 1);
      this.announcement.set(`Switched to Channel ${meta.number}, ${this.copy().nav[id]}`);
      this.showOsd(`CH ${meta.number}`, this.copy().nav[id]);
      if (syncRouter) {
        void this.router.navigateByUrl(meta.route);
      }
    }, 110);

    setTimeout(() => {
      this.switching.set(false);
    }, 280);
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
    this.announcement.set(`Display mode set to ${next.label}`);
    this.showOsd(this.copy().osd.tube, next.label);
  }

  setBrightness(value: number): void {
    const clamped = Math.min(115, Math.max(60, Math.round(value)));
    this.brightness.set(clamped);
    this.showOsd(this.copy().osd.lum, `${clamped}%`, 950);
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
      this.announcement.set(nextOn ? 'Monitor powered on' : 'Monitor powered off');
      if (nextOn) {
        this.showOsd(`CH ${this.activeChannel().number}`, this.copy().nav[this.activeChannelId()]);
      }
      return;
    }

    if (!nextOn) {
      this.powerTransition.set('off');
      this.osdVisible.set(false);
      this.helpOpen.set(false);
      this.announcement.set('Monitor powered off');
      this.beamTimer = setTimeout(() => {
        this.poweredOn.set(false);
        this.powerTransition.set('idle');
      }, 420);
    } else {
      this.poweredOn.set(true);
      this.powerTransition.set('on');
      this.announcement.set('Monitor powered on');
      this.showOsd(`CH ${this.activeChannel().number}`, this.copy().nav[this.activeChannelId()], 1800);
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
    this.announcement.set('Screen degaussed');
    this.showOsd(this.copy().osd.degauss, this.copy().osd.complete, 1300);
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
    this.announcement.set(nextMuted ? 'Audio cues muted' : 'Audio cues enabled');
    this.showOsd(this.copy().osd.audio, nextMuted ? this.copy().osd.muted : this.copy().osd.active, 1100);
  }

  toggleAmbientLoop(): void {
    this.ambientLoop.update((v) => !v);
    this.sfx.playDialClick(this.muted());
    this.pulseAudio(0.35, 140);
  }

  openProject(project: CaseStudy): void {
    this.selectedProject.set(project);
    this.sfx.playDialClick(this.muted());
    this.pulseAudio(0.35, 140);
  }

  closeProject(): void {
    this.selectedProject.set(null);
    this.sfx.playDialClick(this.muted());
    this.pulseAudio(0.25, 120);
  }
}
