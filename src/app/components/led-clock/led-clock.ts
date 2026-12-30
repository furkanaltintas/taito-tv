import {isPlatformBrowser} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import {CrtState} from '../../services/crt-state';

const DIGIT_MAP: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
};

@Component({
  selector: 'app-led-clock',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="toggleFormat()" [attr.aria-label]="ariaTime() + '. ' + state.copy.tv.clock">
      @for (digit of leftDigits(); track $index) {
        <span class="digit">@for (bit of digit; track $index) {<i [class.on]="bit === '1'"></i>}</span>
      }
      <span class="colon"><i [class.on]="colonOn()"></i><i [class.on]="colonOn()"></i></span>
      @for (digit of rightDigits(); track $index) {
        <span class="digit">@for (bit of digit; track $index) {<i [class.on]="bit === '1'"></i>}</span>
      }
    </button>
  `,
  styles: `
    button { display: flex; align-items: center; gap: 8px; padding: 11px 18px; border-radius: 99px; background: #0b0b0a; box-shadow: 0 0 0 4px #2c302c, 0 10px 14px rgb(0 0 0 / 0.55); }
    .digit { display: grid; grid-template-columns: repeat(5, 4px); gap: 1.5px; }
    .colon { display: grid; gap: 8px; }
    i { width: 4px; height: 4px; border-radius: 50%; background: #1f1f1b; }
    i.on { background: #f3dc8f; }
  `,
})
export class LedClock implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  readonly state = inject(CrtState);
  private intervalId: ReturnType<typeof setInterval> | null = null;

  readonly now = signal<Date>(new Date(2026, 11, 29, 20, 42, 0));
  readonly use24Hour = signal(true);
  readonly colonOn = signal(true);

  readonly formattedHours = computed(() => {
    const rawHours = this.now().getHours();
    const h = this.use24Hour() ? rawHours : rawHours % 12 || 12;
    return h.toString().padStart(2, '0');
  });

  readonly formattedMinutes = computed(() => this.now().getMinutes().toString().padStart(2, '0'));

  readonly ariaTime = computed(() => {
    const d = this.now();
    const h = this.formattedHours();
    const m = this.formattedMinutes();
    if (this.use24Hour()) {
      return `${h}:${m}`;
    }
    return `${h}:${m} ${d.getHours() >= 12 ? 'PM' : 'AM'}`;
  });

  readonly leftDigits = computed(() =>
    this.formattedHours()
      .split('')
      .map((ch) => (DIGIT_MAP[ch] ?? DIGIT_MAP['0']).join('').split('')),
  );

  readonly rightDigits = computed(() =>
    this.formattedMinutes()
      .split('')
      .map((ch) => (DIGIT_MAP[ch] ?? DIGIT_MAP['0']).join('').split('')),
  );

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.now.set(new Date());
      this.intervalId = setInterval(() => {
        const current = new Date();
        this.now.set(current);
        this.colonOn.set(current.getSeconds() % 2 === 0);
      }, 1000);
    }
  }

  toggleFormat(): void {
    this.use24Hour.update((v) => !v);
  }

  ngOnDestroy(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }
}
