import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {GAME, PROJECTS, TAPES} from '../../data/projects';
import {CrtState} from '../../services/crt-state';
import {DotGame} from '../dot-game/dot-game';
import {Icon} from '../icon/icon';
import {ProjectStill} from '../project-still/project-still';

@Component({
  selector: 'app-channel-work',
  imports: [DotGame, Icon, ProjectStill, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (state.tapeId() === gameId) {
      <app-dot-game />
    } @else if (project(); as item) {
      <article class="tape" data-ground="ink">
        <app-project-still class="cover" [project]="item" [eager]="true" sizes="(min-width: 1024px) 1000px, 100vw" />
        <div class="body">
          <p class="soft">{{ state.t().work.concept }}, {{ item.year }}. {{ item.kind[state.lang()] }}</p>
          <h1 class="display">{{ item.title }}</h1>
          <p class="summary">{{ item.summary[state.lang()] }}</p>
          <div class="columns">
            <section>
              <h2>{{ state.t().work.question }}</h2>
              <p class="question">{{ item.question[state.lang()] }}</p>
            </section>
            <section>
              <h2>{{ state.t().work.answer }}</h2>
              <p>{{ item.answer[state.lang()] }}</p>
              <h2>{{ state.t().work.parts }}</h2>
              <p>{{ item.parts[state.lang()].join(', ') }}</p>
            </section>
          </div>
          <a class="next" [routerLink]="['/work', next().id]">
            <span class="soft">{{ state.t().work.next }}</span>
            <b class="display">{{ next().title }}<app-icon name="arrow" /></b>
          </a>
          <a class="text-link" routerLink="/work"><app-icon name="back" />{{ state.t().work.all }}</a>
        </div>
      </article>
    } @else {
      <section class="shelf" data-ground="ink">
        <div class="list">
          <h1 class="sr-only">{{ state.t().work.title }}</h1>
          <p class="note soft">{{ state.t().work.note }}</p>
          <ul>
            @for (item of tapes; track item.id; let i = $index) {
              <li>
                <a
                  [routerLink]="['/work', item.id]"
                  [class.shown]="shown() === i"
                  (pointerenter)="shown.set(i)"
                  (focus)="shown.set(i)"
                >
                  <app-project-still class="thumb" [project]="item" [eager]="i === 0" sizes="(min-width: 720px) 1px, 100vw" />
                  <span class="display">{{ item.title }}</span>
                  <span class="meta soft">{{ item.kind[state.lang()] }}, {{ item.year }}</span>
                </a>
              </li>
            }
          </ul>
        </div>
        <div class="viewer" aria-hidden="true">
          @for (item of tapes; track item.id; let i = $index) {
            <app-project-still [class.shown]="shown() === i" [project]="item" [eager]="i === 0" sizes="(min-width: 1024px) 560px, 50vw" />
          }
        </div>
      </section>
    }
  `,
  styles: `
    :host { display: block; min-height: 100%; }
    .shelf, .tape { background: var(--screen); color: var(--on-screen); --focus: var(--bone); }

    .shelf { display: grid; grid-template-columns: minmax(0, 11fr) minmax(0, 10fr); height: 100cqh; min-height: 500px; }
    .list { display: flex; flex-direction: column; justify-content: space-between; min-height: 0; padding: 5cqw 0 4cqw 5cqw; }
    .note { max-width: 36ch; padding-right: 2rem; }
    li a { position: relative; display: grid; align-items: baseline; padding: 0.8cqh 2rem 0.8cqh 0; border-top: 1px solid #40372f; outline-offset: -3px; }
    li .display { font-size: clamp(1.75rem, min(6.2cqw, 6.9cqh), 4.25rem); font-stretch: 70%; transition: font-stretch 320ms var(--ease-out), color 160ms; }
    li .meta { font-size: 0.9375rem; }
    li a.shown .display { font-stretch: 125%; color: var(--ember); }
    .thumb { display: none; }

    .viewer { position: relative; overflow: hidden; }
    .viewer app-project-still { position: absolute; inset: 0; clip-path: inset(0 0 100% 0); transition: clip-path 380ms var(--ease-out); }
    .viewer app-project-still.shown { z-index: 1; clip-path: inset(0); }

    .cover { height: 62cqh; }
    .body { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: start; padding: 2rem clamp(1.5rem, 5cqw, 3.75rem) clamp(2.5rem, 6cqw, 4rem); }
    .body h1 { margin: 0.25rem 0 0.75rem; font-size: clamp(3.25rem, 13cqw, 8.5rem); font-stretch: 115%; line-height: 0.86; }
    .summary { max-width: 40ch; font-size: clamp(1.1875rem, 2.4cqw, 1.625rem); font-weight: 500; line-height: 1.35; text-wrap: pretty; }
    .columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2.5rem clamp(2rem, 6cqw, 5rem); width: 100%; margin: clamp(2.5rem, 6cqw, 4.5rem) 0; }
    .columns p { max-width: 54ch; font-size: 1.0625rem; line-height: 1.6; }
    .columns p + h2 { margin-top: 1.75rem; }
    h2 { margin-bottom: 0.4rem; color: var(--ember); font-weight: 700; }
    .columns .question { font-size: clamp(1.375rem, 2.9cqw, 2rem); font-weight: 600; line-height: 1.25; text-wrap: balance; }
    .next { display: grid; width: 100%; margin-bottom: 1.5rem; padding: 1.5rem 0; border-block: 1px solid #40372f; }
    .next b { display: flex; align-items: center; justify-content: space-between; font-size: clamp(2.25rem, 7cqw, 4.5rem); font-stretch: 80%; transition: font-stretch 320ms var(--ease-out), color 160ms; }
    .next:hover b { font-stretch: 120%; color: var(--ember); }
    .next app-icon { font-size: 0.6em; }

    /* Six tapes on a low screen: the titles matter more than the details. */
    @container tube (min-width: 721px) and (max-height: 520px) {
      li .meta { display: none; }
    }
    @container tube (max-width: 720px) {
      .shelf { display: block; height: auto; }
      .viewer { display: none; }
      .list { gap: 1.5rem; padding: 1.75rem 1.25rem 2.5rem; }
      ul { display: grid; gap: 1.75rem; }
      li a { padding: 0; border: 0; }
      li a.shown .display { font-stretch: 70%; color: inherit; }
      li .display { font-size: 2.5rem; }
      .thumb { display: block; aspect-ratio: 4 / 3; margin-bottom: 0.75rem; }
      .cover { height: 46cqh; }
      .body h1 { font-size: 19cqw; font-stretch: 78%; }
      .columns { grid-template-columns: 1fr; }
    }
  `,
})
export class ChannelWork {
  readonly state = inject(CrtState);
  readonly tapes = TAPES;
  readonly gameId = GAME.id;
  readonly shown = signal(0);

  private readonly index = computed(() => PROJECTS.findIndex((item) => item.id === this.state.tapeId()));
  readonly project = computed(() => PROJECTS[this.index()] ?? null);
  readonly next = computed(() => TAPES[(this.index() + 1) % TAPES.length]);
}
