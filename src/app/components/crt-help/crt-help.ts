import {AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, inject, viewChild} from '@angular/core';
import {CrtState} from '../../services/crt-state';

@Component({
  selector: 'app-crt-help',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="dialog" aria-labelledby="help-title" class="sheet" data-ground="bone">
      <h2 id="help-title" class="display">{{ state.copy.help.title }}</h2>
      <dl>
        @for (item of state.copy.help.items; track item[0]) {
          <div><dt>{{ item[0] }}</dt><dd>{{ item[1] }}</dd></div>
        }
      </dl>
      <button #close type="button" class="action" (click)="state.toggleHelp()">{{ state.copy.help.close }}</button>
    </div>
  `,
  styles: `
    .sheet { position: absolute; inset: 0; z-index: 10; overflow-y: auto; padding: clamp(1.75rem, 5cqw, 3.75rem); background: var(--screen); color: var(--on-screen); --focus: var(--on-screen); }
    h2 { font-size: clamp(1.75rem, 5cqw, 3rem); }
    dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); column-gap: 3rem; margin: 1.5rem 0 2rem; }
    dl div { display: grid; grid-template-columns: 5rem 1fr; padding: 0.7rem 0; border-top: 2px solid currentColor; }
    dt { font-weight: 800; }
  `,
})
export class CrtHelp implements AfterViewInit {
  readonly state = inject(CrtState);
  private readonly close = viewChild.required<ElementRef<HTMLButtonElement>>('close');

  ngAfterViewInit(): void {
    this.close().nativeElement.focus({preventScroll: true});
  }
}
