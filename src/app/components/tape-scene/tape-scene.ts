import {ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, effect, inject, signal, untracked, viewChild} from '@angular/core';
import {PROJECTS, Project} from '../../data/projects';
import {CrtState} from '../../services/crt-state';
import {SoundFx} from '../../services/sound-fx';
import {ProjectStill} from '../project-still/project-still';
import {TapeSpine} from '../tape-spine/tape-spine';

interface Pose {
  x?: number;
  y?: number;
  scale?: number;
  tilt?: number;
  turn?: number;
  roll?: number;
}

/** Spine towards the viewer is 0; -90 stands the cassette up to show its label. */
const pose = ({x = 0, y = 0, scale = 1, tilt = 0, turn = 0, roll = 0}: Pose): string =>
  `perspective(1500px) translate3d(${x}px, ${y}px, 0) scale(${scale}) rotateX(${tilt}deg) rotateY(${turn}deg) rotateZ(${roll}deg)`;

/**
 * Carries a cassette between the picture and the deck whenever the address asks for another project.
 * It ends exactly on the slot, where the deck draws the same spine, so the handover is invisible.
 */
@Component({
  selector: 'app-tape-scene',
  imports: [ProjectStill, TapeSpine],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '(window:pointerdown)': 'skip()',
    '(window:keydown)': 'skip()',
    '(window:resize)': 'skip()',
  },
  template: `
    <div #shade class="shade"></div>
    <div #fade class="cassette-fade">
      <div #cassette class="cassette">
        @if (carried(); as project) {
          <div class="side left"></div>
          <div class="side right"></div>
          <div class="face">
            <div class="label">
              <app-project-still [project]="project" [eager]="true" sizes="200px" />
              <p><b>{{ project.title }}</b><span>{{ project.kind[state.lang()] }}</span></p>
            </div>
            <div class="windows">
            <span class="window full"><i></i></span>
            <span class="moulding"></span>
            <span class="window"><i></i></span>
          </div>
          <span class="screws"></span>
          </div>
          <app-tape-spine class="spine" [project]="project" />
        }
      </div>
    </div>
  `,
  styles: `
    :host { position: fixed; inset: 0; z-index: 30; overflow: hidden; pointer-events: none; }
    .shade { position: absolute; inset: 0; background: #070808; opacity: 0; }
    .cassette { --w: 330px; --d: 40px; --h: calc(var(--w) * 0.55); position: absolute; top: 0; left: 0; width: var(--w); height: var(--d); visibility: hidden; transform-style: preserve-3d; will-change: transform; }
    .cassette > * { position: absolute; }
    .spine { inset: 0; }

    /* Matt shell with a fine grain, a bevelled rim and a recess for the label. */
    .face {
      left: 0;
      bottom: 100%;
      display: grid;
      grid-template-rows: 1fr 37%;
      gap: 6%;
      width: 100%;
      height: var(--h);
      padding: 4.5% 6.5% 4%;
      transform: rotateX(90deg);
      transform-origin: 50% 100%;
      border-radius: 6px 6px 2px 2px;
      background:
        repeating-linear-gradient(115deg, rgb(255 255 255 / 0.018) 0 1px, transparent 1px 3px),
        linear-gradient(160deg, #3d3833, #26221f 45%, #1d1a17);
      box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.13), inset 0 0 0 5px rgb(0 0 0 / 0.16), inset 0 0 0 6px rgb(255 255 255 / 0.05);
    }
    /* Same print as the spine: still on the left, title beside it, orange rule below. */
    .label { display: grid; grid-template-columns: 42% minmax(0, 1fr); min-height: 0; overflow: hidden; border-radius: 2px; border-bottom: 4px solid var(--ember); background: linear-gradient(#f1e9d9, #e3d9c6); box-shadow: 0 0 0 2px #0f0e0c, 0 2px 0 2px rgb(255 255 255 / 0.09); color: var(--ink); }
    .label app-project-still { height: 100%; min-height: 0; }
    .label p { display: flex; flex-direction: column; justify-content: space-between; min-width: 0; padding: 6px 10px; font-size: 0.6875rem; font-weight: 600; line-height: 1.2; }
    .label b { font-family: var(--font-display); font-size: calc(var(--w) * 0.082); font-weight: 850; font-stretch: 75%; line-height: 1; }

    /* Clear windows over the two spools. All the tape is still on the left one. */
    .windows { display: grid; grid-template-columns: 1fr 26% 1fr; gap: 4%; min-height: 0; }
    .window { position: relative; overflow: hidden; border-radius: 4px; background: #0a0908; box-shadow: inset 0 3px 6px #000, 0 0 0 1px #0a0908, 0 1px 0 1px rgb(255 255 255 / 0.12); }
    .window i { position: absolute; top: 50%; left: 50%; height: 190%; aspect-ratio: 1; border-radius: 50%; translate: -50% -50%; background: radial-gradient(circle, #0a0908 0 6%, transparent 6.5%), radial-gradient(circle, transparent 0 15%, #b9b0a0 15.5% 17.5%, transparent 18%), repeating-conic-gradient(#d9d0bf 0 12deg, #716a5f 12deg 60deg); mask: radial-gradient(circle, #000 0 17.5%, transparent 18%); }
    .window::before { content: ""; position: absolute; top: 50%; left: 50%; height: 118%; aspect-ratio: 1; border-radius: 50%; translate: -50% -50%; background: repeating-radial-gradient(circle, #2b1d15 0 1px, #3a281d 1px 2.5px); }
    .window.full::before { height: 210%; }
    .window::after { content: ""; position: absolute; inset: 0; background: linear-gradient(112deg, rgb(255 255 255 / 0.2), rgb(255 255 255 / 0.05) 34%, transparent 35%); }
    .moulding { background: repeating-linear-gradient(#141210 0 2px, #37322d 2px 3px, #26221f 3px 6px) 50% / 100% 62% no-repeat; }
    .screws { position: absolute; inset: 7px; background: radial-gradient(circle, #0c0b0a 0 1.2px, #4c463f 1.6px 3px, transparent 3.4px) 0 0 / 7px 7px no-repeat, radial-gradient(circle, #0c0b0a 0 1.2px, #4c463f 1.6px 3px, transparent 3.4px) 100% 0 / 7px 7px no-repeat, radial-gradient(circle, #0c0b0a 0 1.2px, #4c463f 1.6px 3px, transparent 3.4px) 0 100% / 7px 7px no-repeat, radial-gradient(circle, #0c0b0a 0 1.2px, #4c463f 1.6px 3px, transparent 3.4px) 100% 100% / 7px 7px no-repeat; }

    .side { top: 0; width: var(--h); height: 100%; background: linear-gradient(transparent calc(50% - 1px), #0b0a09 calc(50% - 1px) 50%, #3a3530 50% calc(50% + 1px), transparent 0), linear-gradient(#2f2a26, #171513); }
    .left { left: 0; transform: rotateY(90deg); transform-origin: 0 50%; }
    .right { right: 0; transform: rotateY(-90deg); transform-origin: 100% 50%; }
  `,
})
export class TapeScene implements OnDestroy {
  readonly state = inject(CrtState);
  private readonly sfx = inject(SoundFx);
  private readonly cassette = viewChild.required<ElementRef<HTMLElement>>('cassette');
  /** Fades from outside: opacity on the cassette itself would flatten it to its spine. */
  private readonly fade = viewChild.required<ElementRef<HTMLElement>>('fade');
  private readonly shade = viewChild.required<ElementRef<HTMLElement>>('shade');

  readonly carried = signal<Project | null>(null);
  private ready = false;
  private running: Animation[] = [];
  /** Changes whenever a scene is overtaken, so the old one stops at its next step. */
  private take = 0;

  constructor() {
    afterNextRender(() => (this.ready = true));
    effect(() => {
      const wanted = this.state.projectId();
      untracked(() => {
        if (this.ready) void this.play(wanted);
      });
    });
  }

  ngOnDestroy(): void {
    this.cut();
  }

  /** Any press cuts straight to the end: nobody has to sit through it. */
  skip(): void {
    for (const animation of this.running) animation.finish();
  }

  private async play(wanted: string | null): Promise<void> {
    this.cut();
    const take = this.take;
    const loaded = this.state.tapeId();
    if (loaded === wanted) return;

    const slot = document.querySelector('.tape-seat')?.getBoundingClientRect();
    if (!slot?.width || !this.state.tapeScenes()) {
      this.state.setTape(wanted);
      return;
    }

    if (loaded) await this.eject(loaded, slot, wanted ? 560 : 860, take);
    if (wanted && take === this.take) await this.insert(wanted, slot, loaded ? 1250 : 1600, take);
  }

  private async insert(id: string, slot: DOMRect, duration: number, take: number): Promise<void> {
    if (!(await this.pickUp(id, slot, take))) return;
    const start = this.home(id, slot);
    const hero = this.hero(slot);
    this.state.deckOpen.set(true);
    this.sfx.playTapeMotor(this.state.muted(), duration / 1000);
    await this.move(
      [
        {transform: pose({...start, scale: 0.3, tilt: -90, roll: -5}), easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)'},
        {transform: pose({...hero, tilt: -78, turn: -13, roll: 2}), offset: 0.42, easing: 'ease-in-out'},
        {transform: pose({...hero, y: hero.y - 6, tilt: -72, turn: -7, roll: 1}), offset: 0.56, easing: 'cubic-bezier(0.6, 0, 0.3, 1)'},
        {transform: pose({y: -4, scale: 1.14}), offset: 0.84, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)'},
        {transform: pose({})},
      ],
      [0, 0.5, 0.5, 0],
      [{opacity: 0}, {opacity: 1, offset: 0.08}, {opacity: 1}],
      duration,
    );
    if (take !== this.take) return;
    this.sfx.playTapeClunk(this.state.muted());
    this.state.setTape(id);
    this.putDown();
  }

  private async eject(id: string, slot: DOMRect, duration: number, take: number): Promise<void> {
    if (!(await this.pickUp(id, slot, take))) return;
    this.state.deckOpen.set(true);
    this.sfx.playTapeClunk(this.state.muted());
    this.sfx.playTapeMotor(this.state.muted(), duration / 1000);
    this.state.setTape(null);
    // The shelf has to be on screen before the tape can go back to its place on it.
    await new Promise(requestAnimationFrame);
    if (take !== this.take) return;
    const hero = this.hero(slot);
    const end = this.home(id, slot);
    await this.move(
      [
        {transform: pose({}), easing: 'cubic-bezier(0.2, 0.9, 0.4, 1)'},
        {transform: pose({y: -2, scale: 1.16}), offset: 0.24, easing: 'ease-in-out'},
        {transform: pose({x: hero.x * 0.6, y: hero.y * 0.7, scale: 1 + (hero.scale - 1) * 0.5, tilt: -74, turn: 9, roll: -2}), offset: 0.64, easing: 'ease-in'},
        {transform: pose({...end, scale: 0.3, tilt: -90, roll: 3})},
      ],
      [0, 0.25, 0],
      [{opacity: 1}, {opacity: 1, offset: 0.86}, {opacity: 0}],
      duration,
    );
    if (take === this.take) this.putDown();
  }

  /** Draws the cassette over the slot and waits for its still, so the label never pops in. */
  private async pickUp(id: string, slot: DOMRect, take: number): Promise<boolean> {
    this.carried.set(PROJECTS.find((project) => project.id === id) ?? null);
    const el = this.cassette().nativeElement;
    el.style.setProperty('--w', `${slot.width}px`);
    el.style.setProperty('--d', `${slot.height}px`);
    el.style.left = `${slot.left}px`;
    el.style.top = `${slot.top}px`;
    await new Promise(requestAnimationFrame);
    const still = el.querySelector('img');
    if (still && !still.complete) {
      await Promise.race([still.decode().catch(() => undefined), new Promise((done) => setTimeout(done, 250))]);
    }
    return take === this.take;
  }

  private putDown(): void {
    this.running.forEach((animation) => animation.cancel());
    this.running = [];
    this.cassette().nativeElement.style.visibility = 'hidden';
    this.state.deckOpen.set(false);
  }

  private cut(): void {
    this.take++;
    this.putDown();
  }

  private async move(frames: Keyframe[], shade: number[], fade: Keyframe[], duration: number): Promise<void> {
    const el = this.cassette().nativeElement;
    el.style.visibility = 'visible';
    this.running = [
      el.animate(frames, {duration, fill: 'both'}),
      this.fade().nativeElement.animate(fade, {duration, fill: 'both'}),
      this.shade().nativeElement.animate({opacity: shade}, {duration, fill: 'both'}),
    ];
    await Promise.all(this.running.map((animation) => animation.finished)).catch(() => undefined);
  }

  /** Where the tape lives: its row on the shelf if that is in view, otherwise the middle of the picture. */
  private home(id: string, slot: DOMRect): {x: number; y: number} {
    const tube = document.querySelector('.tube')?.getBoundingClientRect() ?? slot;
    const row = document.querySelector(`#screen li a[href$="/work/${id}"]`)?.getBoundingClientRect();
    const y = row ? row.top + row.height / 2 : 0;
    const visible = row && y > tube.top && y < tube.bottom;
    return {
      x: (visible ? row.left + Math.min(row.width, 320) / 2 : tube.left + tube.width / 2) - slot.left - slot.width / 2,
      y: (visible ? y : tube.top + tube.height / 2) - slot.top,
    };
  }

  /** Held up in front of the picture, as large as fits. */
  private hero(slot: DOMRect): {x: number; y: number; scale: number} {
    const tube = document.querySelector('.tube')?.getBoundingClientRect() ?? slot;
    const scale = Math.min((tube.width * 0.84) / slot.width, (tube.height * 0.72) / (slot.width * 0.55), 1.9);
    return {
      x: tube.left + tube.width / 2 - slot.left - slot.width / 2,
      y: tube.top + tube.height / 2 + slot.width * 0.275 * scale - slot.top,
      scale,
    };
  }
}
