import {isPlatformBrowser} from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {NavigationEnd, Router} from '@angular/router';
import {animate} from 'motion';
import {filter} from 'rxjs';
import {CHANNELS, ChannelId} from './data/studio-data';
import {CrtState} from './services/crt-state';
import {ChannelAbout} from './components/channel-about/channel-about';
import {ChannelContact} from './components/channel-contact/channel-contact';
import {ChannelHome} from './components/channel-home/channel-home';
import {ChannelLab} from './components/channel-lab/channel-lab';
import {ChannelWork} from './components/channel-work/channel-work';
import {CrtChassis} from './components/crt-chassis/crt-chassis';
import {StudioDeck} from './components/studio-deck/studio-deck';
import {StudioSpeaker} from './components/studio-speaker/studio-speaker';

@Component({
  selector: 'app-root',
  imports: [
    CrtChassis,
    StudioDeck,
    StudioSpeaker,
    ChannelHome,
    ChannelWork,
    ChannelAbout,
    ChannelLab,
    ChannelContact,
  ],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'handleKeydown($event)',
    '(window:pointermove)': 'handlePointerMove($event)',
  },
})
export class App implements AfterViewInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  readonly state = inject(CrtState);

  private readonly stageRef = viewChild<ElementRef<HTMLElement>>('stageRef');

  readonly channels = CHANNELS;
  readonly today = signal<Date>(new Date(2026, 11, 29));
  readonly currentYear = computed(() => this.today().getFullYear());
  readonly calendarMonth = computed(() =>
    this.today().toLocaleString('en-US', {month: 'short'}),
  );
  readonly calendarDay = computed(() => this.today().getDate().toString().padStart(2, '0'));
  readonly calendarWeekday = computed(() =>
    this.today().toLocaleString('en-US', {weekday: 'short'}),
  );

  // Subtle GPU-composited wall prop parallax transforms
  readonly posterParallax = computed(() => {
    if (this.state.reducedMotion()) return 'rotate(2deg)';
    const x = (this.state.pointerX() * -8).toFixed(1);
    const y = (this.state.pointerY() * -5).toFixed(1);
    return `translate3d(${x}px, ${y}px, 0) rotate(2deg)`;
  });

  readonly calendarParallax = computed(() => {
    if (this.state.reducedMotion()) return 'rotate(-3deg)';
    const x = (this.state.pointerX() * -6).toFixed(1);
    const y = (this.state.pointerY() * -4).toFixed(1);
    return `translate3d(${x}px, ${y}px, 0) rotate(-3deg)`;
  });

  private pointerFramePending = false;

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.today.set(new Date());
    }

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.state.syncFromUrl(event.urlAfterRedirects, event.id === 1);
      });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || this.state.reducedMotion()) {
      return;
    }
    const stage = this.stageRef()?.nativeElement;
    if (stage) {
      animate(
        stage,
        {opacity: [0, 1], y: [18, 0]},
        {duration: 0.65, ease: [0.16, 1, 0.3, 1]},
      );
    }
    // Trigger brief cold boot calibration card on initial load
    this.state.startBootSequence();
  }

  navigate(id: ChannelId): void {
    this.state.selectChannel(id);
  }

  handlePointerMove(event: PointerEvent): void {
    if (!isPlatformBrowser(this.platformId) || this.state.reducedMotion() || this.pointerFramePending) {
      return;
    }
    this.pointerFramePending = true;
    const {clientX, clientY} = event;
    requestAnimationFrame(() => {
      const nx = (clientX / window.innerWidth) * 2 - 1;
      const ny = (clientY / window.innerHeight) * 2 - 1;
      this.state.setPointer(nx, ny);
      this.pointerFramePending = false;
    });
  }

  handleKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
      if (event.key === 'Escape') {
        if (this.state.helpOpen()) this.state.toggleHelp();
        else if (this.state.selectedProject()) this.state.closeProject();
      }
      return;
    }

    if (event.key === 'Escape') {
      if (this.state.helpOpen()) {
        this.state.toggleHelp();
      } else if (this.state.testCardActive()) {
        this.state.toggleTestCard();
      } else if (this.state.selectedProject()) {
        this.state.closeProject();
      }
      return;
    }

    // Leave browser shortcuts such as Ctrl+P and Ctrl+L alone.
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.key === '?') {
      this.state.toggleHelp();
      return;
    }

    if (event.key === '0') {
      this.state.toggleTestCard();
      return;
    }

    const numericIndex = Number(event.key);
    if (Number.isInteger(numericIndex) && numericIndex >= 1 && numericIndex <= CHANNELS.length) {
      this.state.selectChannel(CHANNELS[numericIndex - 1].id);
      return;
    }

    if (event.key === 'ArrowRight') {
      this.state.stepChannel(1);
    } else if (event.key === 'ArrowLeft') {
      this.state.stepChannel(-1);
    } else if (event.key === 'p' || event.key === 'P') {
      this.state.togglePower();
    } else if (event.key === 'm' || event.key === 'M') {
      this.state.toggleMute();
    } else if (event.key === 'l' || event.key === 'L') {
      this.state.toggleLighting();
    }
  }
}
