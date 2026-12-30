import {AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, effect, inject, signal, viewChild} from '@angular/core';
import {CrtState} from '../../services/crt-state';
import {RemoteLink} from '../../services/remote-link';

/** On-screen sheet with the code that turns a phone into the remote. */
@Component({
  selector: 'app-crt-remote',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="dialog" aria-labelledby="remote-title" class="sheet" data-ground="bone">
      <div class="words">
        <h2 id="remote-title" class="display">{{ state.copy.remote.title }}</h2>
        @switch (link.status()) {
          @case ('ready') {
            <p>{{ state.copy.remote.body }}</p>
            <a [href]="link.address()" target="_blank" rel="noopener">{{ link.address() }}</a>
          }
          @case ('failed') {
            <p role="alert">{{ state.copy.remote.failed }}</p>
            <div class="choices">
              <button type="button" class="action" (click)="link.openPad()">{{ state.copy.remote.here }}</button>
              <button type="button" class="text-link" (click)="link.open()">{{ state.copy.remote.retry }}</button>
            </div>
          }
          @default { <p>{{ state.copy.remote.opening }}</p> }
        }
        <button #close type="button" [class]="link.status() === 'failed' ? 'text-link' : 'action'" (click)="link.togglePanel()">{{ state.copy.remote.close }}</button>
      </div>
      <div class="code" aria-hidden="true">
        @if (link.status() === 'ready' && code(); as qr) {
          <svg [attr.viewBox]="'0 0 ' + qr.size + ' ' + qr.size" shape-rendering="crispEdges"><path [attr.d]="qr.path" /></svg>
        }
      </div>
    </div>
  `,
  styles: `
    .sheet { position: absolute; inset: 0; z-index: 10; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: clamp(1.5rem, 5cqw, 4rem); align-items: center; overflow-y: auto; padding: clamp(1.75rem, 5cqw, 3.75rem); background: var(--screen); color: var(--on-screen); --focus: var(--on-screen); }
    .words { display: grid; justify-items: start; gap: 1.25rem; min-width: 0; }
    h2 { font-size: clamp(2rem, 6.5cqw, 4rem); }
    p { max-width: 32ch; font-size: 1.125rem; font-weight: 500; }
    .choices { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.5rem; }
    a { overflow-wrap: anywhere; font-weight: 700; text-decoration: underline; text-underline-offset: 4px; }
    .code { width: min(40cqw, 62cqh); aspect-ratio: 1; }
    svg { width: 100%; height: 100%; }
    path { fill: var(--ink); }
    @container tube (max-width: 720px) {
      .sheet { grid-template-columns: minmax(0, 1fr); align-content: start; }
      .code { width: min(70cqw, 45cqh); }
    }
  `,
})
export class CrtRemote implements AfterViewInit {
  readonly state = inject(CrtState);
  readonly link = inject(RemoteLink);
  readonly code = signal<{size: number; path: string} | null>(null);
  private readonly close = viewChild.required<ElementRef<HTMLButtonElement>>('close');

  constructor() {
    effect(() => {
      const address = this.link.address();
      if (address) void this.draw(address);
    });
  }

  ngAfterViewInit(): void {
    this.close().nativeElement.focus({preventScroll: true});
  }

  private async draw(address: string): Promise<void> {
    const {encode} = await import('uqr');
    const {data, size} = encode(address, {border: 0, ecc: 'M'});
    const path = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join('');
    this.code.set({size, path});
  }
}
