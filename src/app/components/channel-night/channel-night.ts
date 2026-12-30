import {isPlatformBrowser} from '@angular/common';
import {ChangeDetectionStrategy, Component, ElementRef, OnDestroy, PLATFORM_ID, afterNextRender, inject, viewChild} from '@angular/core';
import {CrtState} from '../../services/crt-state';

/** Channel 88, found only with the antenna: the dot sets over a sea of scanlines, all night. */
@Component({
  selector: 'app-channel-night',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="channel" data-ground="ink">
      <canvas #sea aria-hidden="true"></canvas>
      <h1 class="display">{{ state.copy.night.title }}</h1>
      <p>{{ state.copy.night.body }}</p>
    </section>
  `,
  styles: `
    :host { display: block; height: 100%; }
    section { position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 0.75rem; height: 100%; overflow: hidden; }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    h1, p { position: relative; }
    h1 { max-width: 11ch; font-size: clamp(2.5rem, 9cqw, 6rem); }
    p { max-width: 36ch; font-size: clamp(1rem, 2cqw, 1.25rem); font-weight: 500; }
  `,
})
export class ChannelNight implements OnDestroy {
  readonly state = inject(CrtState);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly sea = viewChild.required<ElementRef<HTMLCanvasElement>>('sea');
  private frame = 0;
  private time = 0;
  private x = 0.62;

  constructor() {
    afterNextRender(() => this.draw());
  }

  ngOnDestroy(): void {
    if (this.isBrowser) cancelAnimationFrame(this.frame);
  }

  private draw(): void {
    const canvas = this.sea().nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const ratio = Math.min(window.devicePixelRatio, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const still = this.state.reducedMotion() || !this.state.ambientLoop();
    if (!still) {
      this.time += 0.016;
      // The dot drifts after the pointer, as slowly as a moon would.
      this.x += (0.62 + this.state.pointerX() * 0.22 - this.x) * 0.025;
    }
    const horizon = height * 0.46;
    const radius = Math.min(width, height) * 0.2;
    const cx = width * this.x;
    const cy = horizon - radius * 0.35 + Math.sin(this.time * 0.35) * radius * 0.25;

    ctx.fillStyle = '#ff5c1f';
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, horizon);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // The reflection is the same dot, cut into the lines of the picture.
    const gap = Math.max(7, height / 60);
    for (let y = horizon + gap; y < height; y += gap) {
      const depth = (y - horizon) / (height - horizon);
      const reach = Math.max(0, 1 - depth * 1.15);
      const sway = Math.sin(this.time * 1.6 + y * 0.09) * radius * (0.1 + depth * 0.45);
      const half = radius * (0.95 - depth * 0.35) * (0.72 + 0.28 * Math.sin(y * 0.31 + this.time));
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#ece3d2';
      ctx.fillRect(0, y, width, 1);
      ctx.globalAlpha = reach;
      ctx.fillStyle = '#ff5c1f';
      ctx.fillRect(cx + sway - half, y - gap * 0.24, half * 2, gap * 0.5);
    }
    ctx.globalAlpha = 1;
    this.frame = requestAnimationFrame(() => this.draw());
  }
}
