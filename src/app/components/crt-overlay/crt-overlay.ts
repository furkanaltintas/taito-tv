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
    <canvas #staticCanvas class="layer noise" [style.opacity]="switching() ? 1 : reception.snow()"></canvas>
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
  `,
})
export class CrtOverlay implements OnDestroy {
  readonly reception = inject(Reception);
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
      const noisy = this.switching() || this.reception.snow() > 0;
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
