import {ChangeDetectionStrategy, Component} from '@angular/core';

/** The O is the dot a tube leaves behind when it is switched off. */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'aria-hidden': 'true'},
  template: `TAIT<span></span>`,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      font-family: var(--font-display);
      font-size: 1.375rem;
      font-weight: 850;
      font-stretch: 130%;
      line-height: 1;
      letter-spacing: -0.02em;
    }
    span { width: 0.74em; height: 0.74em; margin-left: 0.07em; border-radius: 50%; background: var(--ember); }
  `,
})
export class Logo {}
