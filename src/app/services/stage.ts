import {isPlatformBrowser} from '@angular/common';
import {Injectable, PLATFORM_ID, afterNextRender, inject, signal} from '@angular/core';

/** Drivers that draw on the processor. A lit 3D room at full size is far too much for them. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** Whether the television is being rendered in 3D. Until then, and wherever it cannot be, CSS draws it. */
@Injectable({providedIn: 'root'})
export class Stage {
  /** Set once the machine has been checked. The renderer is downloaded only then. */
  readonly wanted = signal(false);
  readonly ready = signal(false);
  /** The graphics hardware cannot keep up, so costly filters are left out as well. */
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
        if (capable && wide.matches) this.wanted.set(true);
      };
      wide.addEventListener?.('change', check);
      check();
    });
  }
}
