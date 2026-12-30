import {isPlatformBrowser} from '@angular/common';
import {ChangeDetectionStrategy, Component, ElementRef, OnDestroy, PLATFORM_ID, effect, inject, viewChild} from '@angular/core';
import {RouterLink} from '@angular/router';
import {CrtState} from '../../services/crt-state';
import {Icon} from '../icon/icon';

@Component({
  selector: 'app-channel-home',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="channel" data-ground="ember">
      <canvas #field aria-hidden="true"></canvas>
      <h1 aria-label="Taito">
        <span aria-hidden="true">TAIT</span><i #dot aria-hidden="true"></i>
      </h1>
      <div #foot class="foot">
        <p>{{ state.copy.home.statement }}</p>
        <div class="actions">
          <a class="action" routerLink="/work">{{ state.copy.home.work }}<app-icon name="arrow" /></a>
          <a class="text-link" routerLink="/contact">{{ state.copy.home.contact }}</a>
        </div>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; min-height: 100%; }
    section { position: relative; display: grid; grid-template: minmax(min-content, 1fr) auto / minmax(0, 1fr); row-gap: 1.5rem; min-height: max(100cqh, 430px); overflow: hidden; }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; }

    /* The wordmark is as wide as the tube; the variable width axis does the fitting. */
    h1 {
      position: relative;
      align-self: center;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.06em;
      font-family: var(--font-display);
      font-weight: 900;
      font-stretch: 116%;
      font-size: 26.4cqw;
      line-height: 0.74;
      letter-spacing: -0.03em;
      animation: widen 900ms var(--ease-out);
    }
    h1 i { width: 0.72em; height: 0.72em; flex: none; border-radius: 50%; background: var(--bone); }
    @keyframes widen { from { font-stretch: 50%; } }

    .foot { position: relative; display: flex; align-items: flex-end; justify-content: space-between; gap: 2rem; }
    .foot p { max-width: 34ch; font-size: clamp(1.0625rem, 2.1cqw, 1.5rem); font-weight: 600; line-height: 1.32; text-wrap: pretty; }
    .actions { white-space: nowrap; display: flex; flex: none; align-items: center; gap: 1.5rem; }

    @container tube (max-width: 720px) {
      .foot { flex-direction: column; align-items: flex-start; gap: 1.25rem; }
      .actions { flex-wrap: wrap; gap: 0.25rem 1.5rem; }
    }
    /* On an upright screen the letters narrow and grow tall instead of shrinking. */
    @container tube (max-aspect-ratio: 1/1) and (max-width: 560px) {
      h1 { flex-wrap: wrap; font-stretch: 60%; font-size: min(56cqw, 34cqh); row-gap: 0.12em; }
      h1 i { width: 0.6em; height: 0.6em; }
    }
  `,
})
export class ChannelHome implements OnDestroy {
  readonly state = inject(CrtState);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly field = viewChild.required<ElementRef<HTMLCanvasElement>>('field');
  private readonly dot = viewChild.required<ElementRef<HTMLElement>>('dot');
  private readonly foot = viewChild.required<ElementRef<HTMLElement>>('foot');
  private frame: number | null = null;
  private observer: ResizeObserver | null = null;
  private time = 0;
  private magnet = {x: 0, y: 0};

  constructor() {
    effect(() => {
      const canvas = this.field().nativeElement;
      const moving = this.state.ambientLoop() && !this.state.reducedMotion() && this.state.poweredOn();
      if (!this.isBrowser) return;
      if (!this.observer && 'ResizeObserver' in window) {
        this.observer = new ResizeObserver(() => this.draw());
        this.observer.observe(canvas);
      }
      this.stop();
      if (moving) this.loop();
      else this.draw();
    });
  }

  ngOnDestroy(): void {
    this.stop();
    this.observer?.disconnect();
  }

  private loop(): void {
    this.time += 0.016;
    this.draw();
    this.frame = requestAnimationFrame(() => this.loop());
  }

  private stop(): void {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
  }

  /** Scan lines bend around the dot, and around the pointer, like a tube next to a magnet. */
  private draw(): void {
    const canvas = this.field().nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const box = canvas.getBoundingClientRect();
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !box.width) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const dot = this.dot().nativeElement.getBoundingClientRect();
    const dotX = dot.left + dot.width / 2 - box.left;
    const dotY = dot.top + dot.height / 2 - box.top;
    const radius = dot.width * 0.5;

    const targetX = ((this.state.pointerX() + 1) / 2) * window.innerWidth - box.left;
    const targetY = ((this.state.pointerY() + 1) / 2) * window.innerHeight - box.top;
    this.magnet.x += (targetX - this.magnet.x) * 0.08;
    this.magnet.y += (targetY - this.magnet.y) * 0.08;

    const top = Math.max(0, dotY - radius * 2.6);
    const bottom = Math.min(this.foot().nativeElement.offsetTop - 6, dotY + radius * 2.6);
    const gap = Math.max(9, height / 58);
    const kick = 1 + this.state.audioEnergy() * 0.8 + (this.state.degaussing() ? 1.2 : 0);
    const swell = radius * (1.02 + Math.sin(this.time * 1.4) * 0.07) * kick;

    ctx.strokeStyle = '#17120f';
    ctx.lineWidth = 1.5;
    for (let y = top; y <= bottom; y += gap) {
      const edge = Math.min(1, (y - top) / (radius * 0.8), (bottom - y) / (radius * 0.8));
      ctx.globalAlpha = 0.6 * Math.max(0, edge);
      ctx.beginPath();
      for (let x = 0; x <= width + 8; x += 8) {
        let offset = this.pull(x - dotX, y - dotY, radius * 1.25, swell);
        offset += this.pull(x - this.magnet.x, y - this.magnet.y, radius * 0.8, radius * 0.34);
        if (x === 0) ctx.moveTo(x, y + offset);
        else ctx.lineTo(x, y + offset);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private pull(dx: number, dy: number, reach: number, strength: number): number {
    const falloff = Math.exp(-(dx * dx + dy * dy) / (reach * reach));
    return Math.sign(dy || 1) * falloff * strength;
  }
}
