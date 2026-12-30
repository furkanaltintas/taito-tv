import {isPlatformBrowser} from '@angular/common';
import {ChangeDetectionStrategy, Component, PLATFORM_ID, computed, inject} from '@angular/core';
import {NavigationEnd, Router, RouterLink} from '@angular/router';
import {filter} from 'rxjs';
import {CHANNELS} from './data/channels';
import {CrtState} from './services/crt-state';
import {Reception} from './services/reception';
import {RemoteLink} from './services/remote-link';
import {SetFault} from './services/set-fault';
import {ChannelAbout} from './components/channel-about/channel-about';
import {ChannelContact} from './components/channel-contact/channel-contact';
import {ChannelLost} from './components/channel-lost/channel-lost';
import {ChannelHome} from './components/channel-home/channel-home';
import {ChannelLab} from './components/channel-lab/channel-lab';
import {ChannelWork} from './components/channel-work/channel-work';
import {CrtChassis} from './components/crt-chassis/crt-chassis';
import {Logo} from './components/logo/logo';
import {StudioDeck} from './components/studio-deck/studio-deck';
import {StudioSpeaker} from './components/studio-speaker/studio-speaker';
import {TapeScene} from './components/tape-scene/tape-scene';
import {Tuner} from './components/tuner/tuner';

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
    ChannelLost,
    Logo,
    RouterLink,
    TapeScene,
    Tuner,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'handleKeydown($event)',
    '(window:pointermove)': 'handlePointerMove($event)',
  },
})
export class App {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  readonly state = inject(CrtState);
  private readonly reception = inject(Reception);
  private readonly fault = inject(SetFault);
  private readonly remote = inject(RemoteLink);

  /** Colour of the picture, which the bezel and the room pick up. */
  readonly ground = computed(() => (this.state.lost() || this.reception.hiddenStation() ? 'ink' : this.state.activeChannel().ground));
  readonly light = computed(() => (this.state.poweredOn() ? this.ground() : 'off'));

  readonly posterParallax = computed(() => {
    if (this.state.reducedMotion()) return 'rotate(2deg)';
    const x = (this.state.pointerX() * -8).toFixed(1);
    const y = (this.state.pointerY() * -5).toFixed(1);
    return `translate3d(${x}px, ${y}px, 0) rotate(2deg)`;
  });

  private pointerFramePending = false;

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.state.syncFromUrl(event.urlAfterRedirects, event.id === 1);
      });
  }

  focusScreen(event: Event): void {
    event.preventDefault();
    document.getElementById('screen')?.focus();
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
        else if (this.state.projectId()) this.state.closeProject();
      }
      return;
    }

    if (event.key === 'Escape') {
      if (this.remote.panelOpen()) {
        this.remote.togglePanel();
      } else if (this.state.helpOpen()) {
        this.state.toggleHelp();
      } else if (this.state.testCardActive()) {
        this.state.toggleTestCard();
      } else if (this.state.projectId()) {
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
    } else if (event.key === 't' || event.key === 'T') {
      this.fault.knock();
    }
  }
}
