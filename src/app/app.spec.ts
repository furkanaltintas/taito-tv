import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {Title} from '@angular/platform-browser';
import {Router, provideRouter} from '@angular/router';
import {App} from './app';
import {routes} from './app.routes';
import {COPY} from './data/copy';
import {PROJECTS} from './data/projects';
import {RemotePad} from './components/remote-pad/remote-pad';
import {CrtState} from './services/crt-state';
import {HIDDEN_ANGLE, Reception} from './services/reception';
import {RemoteLink} from './services/remote-link';
import {TAPES} from './data/projects';

describe('App', () => {
  let state: CrtState;
  let element: HTMLElement;

  async function open(url: string): Promise<void> {
    const fixture = TestBed.createComponent(App);
    element = fixture.nativeElement;
    state = TestBed.inject(CrtState);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    document.cookie = 'lang=en; path=/';
    window.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
    await TestBed.configureTestingModule({imports: [App], providers: [provideRouter(routes), provideHttpClient()]}).compileComponents();
  });

  it('opens a project from its address and loads its tape', async () => {
    await open('/work/forma-foundry');
    expect(state.projectId()).toBe('forma-foundry');
    expect(element.querySelector('h1.display')?.textContent).toBe('Forma');
    expect(element.querySelector('.tape-slot')?.textContent).toContain('Forma');
    expect(TestBed.inject(Title).getTitle()).toBe('Forma | Taito');
  });

  it('changes and ejects tapes at once when motion is reduced', async () => {
    await open('/work');
    await TestBed.inject(Router).navigateByUrl('/work/kuro-radio');
    TestBed.tick();
    expect(state.tapeId()).toBe('kuro-radio');
    await TestBed.inject(Router).navigateByUrl('/work');
    TestBed.tick();
    expect(state.tapeId()).toBeNull();
  });

  it('ejects the tape when the slot is pressed', async () => {
    await open('/work/kuro-radio');
    const slot = element.querySelector<HTMLAnchorElement>('.tape-slot')!;
    expect(slot.getAttribute('aria-label')).toBe(COPY.en.deck.eject);
    slot.click();
    await new Promise((done) => setTimeout(done));
    TestBed.tick();
    expect(state.tapeId()).toBeNull();
    expect(slot.getAttribute('aria-label')).toBe(COPY.en.deck.load);
  });

  it('shows the lost channel for unknown pages and unknown projects', async () => {
    await open('/work/nope');
    expect(state.lost()).toBe(true);
    expect(element.querySelector('app-channel-lost')).toBeTruthy();
    await TestBed.inject(Router).navigateByUrl('/about');
    expect(state.lost()).toBe(false);
  });

  it('leaves browser shortcuts alone', async () => {
    await open('/');
    window.dispatchEvent(new KeyboardEvent('keydown', {key: 'p', ctrlKey: true}));
    expect(state.poweredOn()).toBe(true);
    window.dispatchEvent(new KeyboardEvent('keydown', {key: 'p'}));
    expect(state.poweredOn()).toBe(false);
  });

  it('finds channel 88 with the antenna and loses it on the next page', async () => {
    await open('/about');
    const reception = TestBed.inject(Reception);
    reception.turn(20);
    expect(reception.snow()).toBeGreaterThan(0.5);
    reception.turn(HIDDEN_ANGLE - 3);
    reception.settle();
    TestBed.tick();
    expect(reception.angle()).toBe(HIDDEN_ANGLE);
    expect(element.querySelector('app-channel-night')).toBeTruthy();
    await TestBed.inject(Router).navigateByUrl('/lab');
    TestBed.tick();
    expect(reception.snow()).toBe(0);
    expect(element.querySelector('app-channel-night')).toBeNull();
  });

  it('obeys the phone remote', async () => {
    await open('/');
    const settle = () => new Promise((done) => setTimeout(done));
    const remote = TestBed.inject(RemoteLink);
    remote.press('tape');
    await settle();
    expect(state.projectId()).toBe(TAPES[0].id);
    remote.press('prev');
    await settle();
    expect(state.projectId()).toBe(TAPES.at(-1)?.id);
    remote.press('tape');
    await settle();
    expect(state.projectId()).toBeNull();
    remote.press('power');
    expect(state.poweredOn()).toBe(false);
  });

  it('lays the remote beside the set when there is no server for a phone', async () => {
    await open('/work');
    const remote = TestBed.inject(RemoteLink);
    remote.panelOpen.set(true);
    remote.openPad();
    expect(remote.panelOpen()).toBe(false);
    const pad = TestBed.createComponent(RemotePad);
    await pad.whenStable();
    pad.nativeElement.querySelectorAll('.key.tall')[2].click();
    await pad.whenStable();
    expect(state.activeChannelId()).toBe('about');
  });

  it('draws the remote instead of the television on a phone link', async () => {
    await open('/remote/ABCDEFGH');
    expect(element.querySelector('app-crt-chassis')).toBeNull();
    await TestBed.inject(Router).navigateByUrl('/remote/nope');
    TestBed.tick();
    expect(state.lost()).toBe(true);
  });

  it('translates every project and switches language', async () => {
    await open('/work');
    state.toggleLang();
    expect(state.t()).toBe(COPY.tr);
    expect(document.documentElement.lang).toBe('tr');
    for (const project of PROJECTS) {
      expect(project.summary.tr).not.toBe(project.summary.en);
      expect(project.parts.tr.length).toBe(project.parts.en.length);
    }
  });
});
