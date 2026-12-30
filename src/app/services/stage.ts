import {isPlatformBrowser} from '@angular/common';
import {Injectable, PLATFORM_ID, afterNextRender, inject, signal} from '@angular/core';

/** Drivers that draw on the processor. A lit 3D room at full size is far too much for them. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/**
 * How the television is shown. A capable machine renders it in 3D, any other one lays out photographs
 * of that render. Until either is there, and in a narrow window, CSS draws it.
 */
@Injectable({providedIn: 'root'})
export class Stage {
  /** Set once the machine has been checked. The renderer is downloaded only then. */
  readonly wanted = signal(false);
  readonly ready = signal(false);
  /** The photographs are in place. */
  readonly printed = signal(false);
  /** The window has room for the whole set. */
  readonly wide = signal(false);
  /** No graphics hardware, or none that keeps up: photographs take over and costly filters are left out. */
  readonly slow = signal(false);

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    afterNextRender(() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      const info = gl?.getExtension('WEBGL_debug_renderer_info');
      const capable = !!gl && !SOFTWARE.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      this.slow.set(!capable);
      // A narrow window shows almost nothing but the picture. It can still grow later.
      const wide = window.matchMedia('(min-width: 1024px)');
      const check = () => {
        if (!wide.matches) return;
        this.wide.set(true);
        if (capable) this.wanted.set(true);
      };
      wide.addEventListener?.('change', check);
      check();
    });
  }
}
