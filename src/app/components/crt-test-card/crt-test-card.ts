import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {CrtState} from '../../services/crt-state';

@Component({
  selector: 'app-crt-test-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card" role="img" [attr.aria-label]="state.copy.tv.testCard">
      <div class="bars">
        @for (color of bars; track color) {
          <i [style.background]="color"></i>
        }
      </div>
      <div class="ring"><i></i></div>
    </div>
  `,
  styles: `
    .card { position: relative; display: grid; place-items: center; height: 100%; background: #17120f; }
    .bars { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(7, 1fr); }
    .ring {
      position: relative;
      display: grid;
      place-items: center;
      width: 62cqmin;
      aspect-ratio: 1;
      border: 1.2cqmin solid var(--bone);
      border-radius: 50%;
      background:
        linear-gradient(var(--bone) 0 0) 50% / 0.4cqmin 100% no-repeat,
        linear-gradient(var(--bone) 0 0) 50% / 100% 0.4cqmin no-repeat,
        var(--ink);
    }
    .ring i { width: 26cqmin; aspect-ratio: 1; border-radius: 50%; background: var(--ember); }
  `,
})
export class CrtTestCard {
  readonly state = inject(CrtState);
  readonly bars = ['#cfc9bd', '#cdb92c', '#2fb0ba', '#33a05a', '#b0409f', '#c93a2b', '#2749ae'];
}
