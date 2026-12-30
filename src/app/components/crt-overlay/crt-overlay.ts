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
import {DisplayMode} from '../../data/studio-data';
import {CrtState} from '../../services/crt-state';

@Component({
  selector: 'app-crt-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Scanline & phosphor aperture mask -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
      [class]="modeClass()"
    ></div>

    <!-- Curved optical glass reflection & bezel vignette -->
    <div
      aria-hidden="true"
      class="crt-glass-reflection pointer-events-none absolute inset-0 z-30"
    ></div>

    <!-- Dynamic pointer-reactive glass specular sheen -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute -inset-12 z-30 opacity-60 transition-transform duration-300 ease-out"
      [style.transform]="sheenTransform()"
      style="background: radial-gradient(ellipse 38% 26% at 30% 24%, rgba(255,255,255,0.085) 0%, rgba(255,255,255,0.02) 48%, transparent 74%);"
    ></div>

    <!-- Classic transient CRT On-Screen Display (OSD) -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute top-4 right-5 z-35 select-none text-right font-mono transition-all duration-200"
      [class.opacity-100]="state.osdVisible()"
      [class.translate-y-0]="state.osdVisible()"
      [class.opacity-0]="!state.osdVisible()"
      [class.-translate-y-1]="!state.osdVisible()"
    >
      <p
        class="text-lg font-semibold leading-none tracking-[0.14em]"
        [style.color]="state.activeChannel().accent"
        style="text-shadow: 0 0 10px rgba(0,0,0,0.95), 0 1px 0 rgba(0,0,0,0.95);"
      >
        {{ state.osdText() }}
      </p>
      @if (state.osdSubtext()) {
        <p
          class="mt-1 text-[10px] tracking-[0.2em] text-slate-200 uppercase"
          style="text-shadow: 0 1px 4px rgba(0,0,0,0.95);"
        >
          {{ state.osdSubtext() }}
        </p>
      }
    </div>

    <!-- Analog static noise burst on channel switch -->
    <canvas
      #staticCanvas
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 z-40 h-full w-full transition-opacity duration-150"
      [class.opacity-0]="!switching()"
      [class.opacity-85]="switching()"
    ></canvas>
  `,
})
export class CrtOverlay implements OnDestroy {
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
    const y = (this.state.pointerY() * -12).toFixed(1);
    return `translate3d(${x}px, ${y}px, 0)`;
  });

  private rafId: number | null = null;

  modeClass(): string {
    switch (this.mode()) {
      case 'crisp':
        return 'crt-scanlines-crisp opacity-70';
      case 'broadcast':
        return 'crt-scanlines-broadcast opacity-95';
      default:
        return 'crt-scanlines-classic opacity-80';
    }
  }

  constructor() {
    effect(() => {
      const isSwitching = this.switching();
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      if (isSwitching) {
        this.startStaticBurst();
      } else {
        this.stopStaticBurst();
      }
    });
  }

  private startStaticBurst(): void {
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

      const barY = Math.floor(Math.random() * height);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.fillRect(0, barY, width, 6);

      this.rafId = requestAnimationFrame(render);
    };

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = requestAnimationFrame(render);
  }

  private stopStaticBurst(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  ngOnDestroy(): void {
    this.stopStaticBurst();
  }
}
