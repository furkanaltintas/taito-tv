import {ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, computed, effect, inject, signal, viewChild} from '@angular/core';
import {DisplayMode} from '../../data/channels';
import {CrtState} from '../../services/crt-state';
import {PictureLight} from '../../services/picture-light';
import {FRAGMENT, VERTEX} from './glass-shader';

const LINES: Record<DisplayMode, number> = {crisp: 0, classic: 1, broadcast: 2};

/**
 * The faceplate of the tube, over the picture and under nothing.
 * It draws only when something on it changes, so a still page costs no frames.
 */
@Component({
  selector: 'app-crt-glass',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'aria-hidden': 'true', '[class.plain]': 'plain()'},
  template: `
    <canvas #glass></canvas>
    @if (plain()) {
      <!-- Photographs of the same glass, in front of a picture and with the set off. -->
      <img src="images/set/glass.webp" alt="" [class.gone]="!look().power" />
      <img src="images/set/glass-off.webp" alt="" [class.gone]="look().power" />
      @if (look().power && look().lines) {
        <i [class.coarse]="look().lines === 2"></i>
      }
    }
  `,
  styles: `
    :host { position: absolute; inset: 0; z-index: 20; pointer-events: none; }
    canvas { width: 100%; height: 100%; }
    :host(.plain) canvas { display: none; }
    img, i { position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; transition: opacity 400ms; }
    .gone { opacity: 0; }
    i { background: repeating-linear-gradient(rgb(0 0 0 / 0.13) 0 1px, transparent 1px 3px); }
    .coarse { background: repeating-linear-gradient(rgb(0 0 0 / 0.27) 0 2px, transparent 2px 5px); }
  `,
})
export class CrtGlass implements OnDestroy {
  private readonly state = inject(CrtState);
  private readonly light = inject(PictureLight);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('glass');
  readonly plain = signal(false);

  private gl: WebGL2RenderingContext | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private observer: ResizeObserver | null = null;
  private pixels: [number, number] | null = null;
  private frame = 0;
  /** The picture fades out behind the glass, it does not jump. */
  private power = 1;
  private lamp = 0;

  /** Everything the drawing depends on. */
  readonly look = computed(() => ({
    eye: this.state.reducedMotion() ? ([0, 0] as const) : ([this.state.pointerX(), this.state.pointerY()] as const),
    power: this.state.poweredOn() && this.state.powerTransition() !== 'off' ? 1 : 0,
    lamp: this.state.lightingMode() === 'studio' ? 1 : 0,
    lines: LINES[this.state.displayMode()],
  }));

  constructor() {
    afterNextRender(() => this.setUp());
    effect(() => {
      this.look();
      this.request();
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
    this.observer?.disconnect();
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private setUp(): void {
    const canvas = this.canvas().nativeElement;
    const start = () => {
      this.gl = this.compile(canvas);
      this.plain.set(!this.gl);
      this.request();
    };
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.gl = null;
    });
    canvas.addEventListener('webglcontextrestored', start);
    if ('ResizeObserver' in window) {
      this.observer = new ResizeObserver(([entry]) => {
        // Exact device pixels where the browser tells them: fine lines beat against any rescaling.
        const exact = entry.devicePixelContentBoxSize?.[0];
        this.pixels = exact ? [exact.inlineSize, exact.blockSize] : null;
        this.request();
      });
      try {
        this.observer.observe(canvas, {box: 'device-pixel-content-box'});
      } catch {
        this.observer.observe(canvas);
      }
    }
    this.power = this.look().power;
    start();
  }

  private compile(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
    const gl = canvas.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false});
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('The glass shader did not compile.', gl.getProgramInfoLog(program));
      return null;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'corner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    this.uniforms = {};
    for (const name of ['size', 'ratio', 'eye', 'power', 'lamp', 'lines']) this.uniforms[name] = gl.getUniformLocation(program, name);
    return gl;
  }

  private request(): void {
    if (!this.gl || this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
    });
  }

  private draw(): void {
    const {gl, uniforms} = this;
    const canvas = this.canvas().nativeElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!gl || !width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    const [w, h] = this.pixels ?? [Math.round(width * ratio), Math.round(height * ratio)];
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    const {eye, power, lamp, lines} = this.look();
    // The collapsing picture stays visible while the set switches off.
    const target = power || this.state.powerTransition() === 'off' ? 1 : 0;
    const settle = (from: number, to: number) => (this.state.reducedMotion() || Math.abs(to - from) < 0.02 ? to : from + (to - from) * 0.22);
    this.power = settle(this.power, target);
    this.lamp = settle(this.lamp, lamp);

    gl.uniform2f(uniforms['size'], width, height);
    gl.uniform1f(uniforms['ratio'], ratio);
    gl.uniform2f(uniforms['eye'], ...eye);
    gl.uniform1f(uniforms['power'], this.power);
    gl.uniform1f(uniforms['lamp'], this.lamp);
    gl.uniform1f(uniforms['lines'], lines);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.power !== target || this.lamp !== lamp) this.request();
  }
}
