import {isPlatformBrowser} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {DisplayMode} from '../../data/channels';
import {CrtState} from '../../services/crt-state';
import {Reception} from '../../services/reception';
import {SetFault} from '../../services/set-fault';
import {TapeWind} from '../../services/tape-wind';

@Component({
  selector: 'app-crt-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'aria-hidden': 'true'},
  template: `
    <div class="layer scan" [class]="'scan-' + mode()"></div>
    <div class="layer shine" [style.transform]="sheenTransform()"></div>
    <p class="osd" [class.visible]="state.osdVisible()">
      <b>{{ state.osdText() }}</b><span>{{ state.osdSubtext() }}</span>
    </p>
    @if (fault.slipping()) {
      <div class="layer blanking"></div>
    }
    <canvas #staticCanvas class="layer noise" [style.opacity]="switching() ? 1 : grain()"></canvas>
    @if (wind.direction(); as direction) {
      <div class="layer bands" [class.back]="direction < 0"><i></i><i></i><i></i></div>
    }
  `,
  styles: `
    :host, .layer { position: absolute; inset: 0; pointer-events: none; }
    :host { z-index: 20; overflow: hidden; }

    /* The lamp across the room, reflected in the top of the glass. */
    .shine { inset: -8% -4%; background: linear-gradient(168deg, rgb(255 255 255 / 0.13), rgb(255 255 255 / 0.04) 19%, transparent 19.4%); transition: transform 300ms ease-out; }

    .osd { position: absolute; top: clamp(1.5rem, 5cqw, 3.5rem); right: clamp(1.5rem, 5cqw, 3.75rem); display: grid; justify-items: end; padding: 0.5rem 0.75rem; background: var(--screen); color: var(--on-screen); opacity: 0; transition: opacity 180ms; }
    .osd b { font-family: var(--font-display); font-weight: 850; font-stretch: 130%; font-size: clamp(1.5rem, 4cqw, 2.5rem); line-height: 1; }
    .osd span { font-weight: 700; }

    .noise { width: 100%; height: 100%; image-rendering: pixelated; opacity: 0; transition: opacity 120ms; }
    .visible { opacity: 1; }

    /* The black gap between two frames, which normally stays out of sight. */
    .blanking { inset: 0 0 auto; height: 13%; background: linear-gradient(transparent, #060505 14% 78%, rgb(255 255 255 / 0.5) 80% 82%, transparent 84%); animation: roll 1500ms linear infinite; }
    @keyframes roll { from { transform: translateY(-110%); } to { transform: translateY(880%); } }

    /* Tracking noise: torn white bars that run across the picture while the tape is wound. */
    .bands i { position: absolute; inset: 0 -4% auto; height: 9%; background: repeating-linear-gradient(transparent 0 3px, rgb(255 255 255 / 0.5) 3px 4px, transparent 4px 7px), repeating-linear-gradient(94deg, rgb(255 255 255 / 0.34) 0 13px, transparent 13px 31px, rgb(255 255 255 / 0.2) 31px 36px, transparent 36px 67px); mask: linear-gradient(transparent, #000 35% 70%, transparent); animation: band 900ms linear infinite; }
    .bands i:nth-child(2) { height: 5%; animation-duration: 640ms; animation-delay: -300ms; }
    .bands i:nth-child(3) { height: 13%; animation-duration: 1300ms; animation-delay: -800ms; }
    .back i { animation-direction: reverse; }
    @keyframes band { from { top: 104%; } to { top: -16%; } }
  `,
})
export class CrtOverlay implements OnDestroy {
  readonly reception = inject(Reception);
  readonly wind = inject(TapeWind);
  readonly fault = inject(SetFault);
  /** Snow from the antenna, or the light noise of a wound tape or a slipping picture. */
  readonly grain = computed(() => Math.max(this.reception.snow(), this.wind.direction() || this.fault.slipping() ? 0.13 : 0));
  private readonly platformId = inject(PLATFORM_ID);
  readonly state = inject(CrtState);
  private readonly staticCanvas = viewChild<ElementRef<HTMLCanvasElement>>('staticCanvas');

  readonly mode = input.required<DisplayMode>();
  readonly switching = input<boolean>(false);

  readonly sheenTransform = computed(() => {
    if (this.state.reducedMotion()) {
      return 'translate3d(0, 0, 0)';
    }
    const x = (this.state.pointerX() * -18).toFixed(1);
    const y = (this.state.pointerY() * -8).toFixed(1);
    return `translate3d(${x}px, ${y}px, 0)`;
  });

  private rafId: number | null = null;

  constructor() {
    effect(() => {
      const noisy = this.switching() || this.grain() > 0;
      const moving = this.state.ambientLoop() && !this.state.reducedMotion();
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      if (noisy) {
        this.startStatic(moving || this.switching());
      } else {
        this.stopStatic();
      }
    });
  }

  private startStatic(moving: boolean): void {
    const canvas = this.staticCanvas()?.nativeElement;
    if (!canvas) return;
    const width = 220;
    const height = 130;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const imageData = ctx.createImageData(width, height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const lum = Math.random() > 0.35 ? Math.floor(Math.random() * 210) : Math.floor(Math.random() * 60);
        data[i] = lum;
        data[i + 1] = lum;
        data[i + 2] = Math.min(255, lum + 12);
        data[i + 3] = 200;
      }
      ctx.putImageData(imageData, 0, 0);

      if (this.switching()) {
        const barY = Math.floor(Math.random() * height);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.fillRect(0, barY, width, 6);
      }
      if (moving) this.rafId = requestAnimationFrame(render);
    };

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = requestAnimationFrame(render);
  }

  private stopStatic(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  ngOnDestroy(): void {
    this.stopStatic();
  }
}
