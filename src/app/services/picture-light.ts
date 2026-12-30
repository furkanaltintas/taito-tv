import {isPlatformBrowser} from '@angular/common';
import {Injectable, PLATFORM_ID, computed, effect, inject, signal, untracked} from '@angular/core';
import {CrtState} from './crt-state';
import {Reception} from './reception';

export const MAP_WIDTH = 48;
export const MAP_HEIGHT = 32;
const PERIOD = 300;
/** Enough for any channel, and a cap on the work if one ever grows. */
const MAX_PARTS = 140;

/**
 * What the picture gives off. The screen is live HTML, which no browser hands to WebGL as a texture,
 * so its coloured parts are drawn small into a canvas a few times a second. That canvas is the
 * emission map: the phosphor of the rendered tube glows with it, and the set and the room are lit by it.
 */
@Injectable({providedIn: 'root'})
export class PictureLight {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly state = inject(CrtState);
  private readonly reception = inject(Reception);
  private ctx: CanvasRenderingContext2D | null = null;
  private last: Uint8ClampedArray | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;

  /** Counts up whenever the map has changed enough to see. */
  readonly version = signal(0);
  /** Average colour, 0 to 1 per channel as displayed. */
  readonly mean = signal<readonly [number, number, number]>([0, 0, 0]);
  readonly power = computed(() => (this.state.poweredOn() && this.state.powerTransition() !== 'off' ? this.state.brightness() / 100 : 0));

  constructor() {
    if (!this.isBrowser) return;
    effect(() => {
      this.state.activeChannelId();
      this.state.lost();
      this.state.tapeId();
      this.state.testCardActive();
      this.state.switching();
      this.reception.hiddenStation();
      if (this.power()) requestAnimationFrame(() => this.sample());
    });
    effect(() => {
      const live = this.power() > 0;
      untracked(() => {
        clearInterval(this.timer);
        if (live) this.timer = setInterval(() => this.sample(), PERIOD);
      });
    });
  }

  /** The emission map itself. */
  get map(): HTMLCanvasElement | null {
    return this.context()?.canvas ?? null;
  }

  sample(): void {
    const screen = document.getElementById('screen');
    const ctx = this.context();
    if (!screen || !ctx || document.hidden) return;
    const box = screen.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const sx = MAP_WIDTH / screen.clientWidth;
    const sy = MAP_HEIGHT / screen.clientHeight;

    ctx.globalAlpha = 1;
    ctx.fillStyle = this.state.switching() ? '#85858a' : getComputedStyle(screen).backgroundColor;
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    if (!this.state.switching()) {
      const parts = screen.querySelectorAll<HTMLElement>('*');
      for (let i = 0; i < parts.length && i < MAX_PARTS; i++) this.paint(ctx, parts[i], box, sx, sy);
    }
    this.publish(ctx.getImageData(0, 0, MAP_WIDTH, MAP_HEIGHT).data);
  }

  private paint(ctx: CanvasRenderingContext2D, el: HTMLElement, box: DOMRect, sx: number, sy: number): void {
    const rect = el.getBoundingClientRect();
    if (rect.bottom < box.top || rect.top > box.bottom || rect.width * sx < 1 || rect.height * sy < 1) return;
    const at = [(rect.left - box.left) * sx, (rect.top - box.top) * sy, rect.width * sx, rect.height * sy] as const;
    const style = getComputedStyle(el);
    ctx.globalAlpha = Number(style.opacity);
    if (el instanceof HTMLImageElement) {
      if (el.complete && el.naturalWidth) ctx.drawImage(el, ...at);
    } else if (el instanceof HTMLCanvasElement) {
      if (el.width) ctx.drawImage(el, ...at);
    } else if (/^H[12]$/.test(el.tagName)) {
      // Letters cover a bit more than half of their line.
      ctx.globalAlpha *= 0.55;
      ctx.fillStyle = style.color;
      ctx.fillRect(...at);
    } else if (!style.backgroundColor.endsWith(', 0)')) {
      ctx.fillStyle = style.backgroundColor;
      ctx.beginPath();
      if (style.borderRadius === '50%') ctx.ellipse(at[0] + at[2] / 2, at[1] + at[3] / 2, at[2] / 2, at[3] / 2, 0, 0, Math.PI * 2);
      else ctx.rect(...at);
      ctx.fill();
    }
  }

  private publish(data: Uint8ClampedArray): void {
    const sum = [0, 0, 0];
    let change = 0;
    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        sum[c] += data[i + c];
        change += this.last ? Math.abs(data[i + c] - this.last[i + c]) : 255;
      }
    }
    const pixels = data.length / 4;
    if (change / pixels < 2) return;
    this.last = data;
    this.mean.set([sum[0] / pixels / 255, sum[1] / pixels / 255, sum[2] / pixels / 255]);
    this.version.update((v) => v + 1);
  }

  private context(): CanvasRenderingContext2D | null {
    if (!this.ctx && this.isBrowser) {
      const canvas = document.createElement('canvas');
      canvas.width = MAP_WIDTH;
      canvas.height = MAP_HEIGHT;
      this.ctx = canvas.getContext('2d', {willReadFrequently: true});
    }
    return this.ctx;
  }
}
