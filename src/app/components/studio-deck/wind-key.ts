import {Directive, ElementRef, OnDestroy, inject, input} from '@angular/core';
import {TapeWind} from '../../services/tape-wind';

/** Winds the tape while the key is held. On a link, a short press still follows the link. */
@Directive({
  selector: '[appWindKey]',
  host: {
    style: '-webkit-touch-callout: none; user-select: none',
    draggable: 'false',
    '(pointerdown)': 'press($event)',
    '(pointerup)': 'release()',
    '(pointercancel)': 'release()',
    '(pointerleave)': 'release()',
    '(blur)': 'release()',
    '(keydown)': 'onKeydown($event)',
    '(keyup)': 'onKeyup()',
    '(contextmenu)': '$event.preventDefault()',
  },
})
export class WindKey implements OnDestroy {
  readonly appWindKey = input.required<-1 | 1>();
  private readonly wind = inject(TapeWind);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly isLink = this.el.tagName === 'A';
  private timer: ReturnType<typeof setTimeout> | undefined;
  private winding = false;
  private swallowClick = false;

  constructor() {
    // Runs before the router's own listener, so letting go after a wind does not change the tape.
    this.el.addEventListener?.(
      'click',
      (event) => {
        if (!this.swallowClick) return;
        this.swallowClick = false;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      {capture: true},
    );
  }

  ngOnDestroy(): void {
    this.release();
  }

  press(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.swallowClick = false;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.begin(), this.isLink ? 320 : 0);
  }

  release(): void {
    clearTimeout(this.timer);
    if (!this.winding) return;
    this.winding = false;
    this.wind.stop();
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.isLink || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    if (!event.repeat) this.begin();
  }

  onKeyup(): void {
    if (!this.isLink) this.release();
  }

  private begin(): void {
    this.winding = true;
    this.swallowClick = this.isLink;
    this.wind.start(this.appWindKey());
  }
}
