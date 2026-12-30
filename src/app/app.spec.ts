import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {Title} from '@angular/platform-browser';
import {Router, provideRouter} from '@angular/router';
import {App} from './app';
import {routes} from './app.routes';
import {COPY} from './data/copy';
import {PROJECTS} from './data/projects';
import {CrtState} from './services/crt-state';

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
