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
    <button
      type="button"
      (click)="toggleFormat()"
      class="group relative flex items-center gap-2 rounded-full border border-[#3a2622] bg-[#0e0c0d] px-4 py-2 shadow-[0_14px_30px_rgba(0,0,0,0.65),inset_0_2px_8px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] ring-2 ring-[#6a261e]/80 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#ffd166]"
      [attr.aria-label]="'Studio clock showing ' + ariaTime() + '. Activate to toggle 12 or 24 hour format.'"
      [title]="'Toggle 12H / 24H (' + (use24Hour() ? '24H' : '12H') + ')'"
    >
      <span class="flex items-center gap-1.5" aria-hidden="true">
        @for (digit of leftDigits(); track $index) {
          <span class="grid grid-cols-5 gap-[2px]">
            @for (bit of digit; track $index) {
              <span
                class="h-[3.5px] w-[3.5px] rounded-full transition-opacity duration-150"
                [class]="bit === '1'
                  ? 'bg-[#ffd166] shadow-[0_0_5px_rgba(255,209,102,0.9)]'
                  : 'bg-white/[0.045]'"
              ></span>
            }
          </span>
        }
      </span>

      <span class="flex flex-col gap-1.5 px-0.5" aria-hidden="true">
        <span
          class="h-[4px] w-[4px] rounded-full transition-opacity duration-200"
          [class]="colonOn()
            ? 'bg-[#ffd166] shadow-[0_0_5px_rgba(255,209,102,0.9)] opacity-100'
            : 'bg-white/[0.06] opacity-60'"
        ></span>
        <span
          class="h-[4px] w-[4px] rounded-full transition-opacity duration-200"
          [class]="colonOn()
            ? 'bg-[#ffd166] shadow-[0_0_5px_rgba(255,209,102,0.9)] opacity-100'
            : 'bg-white/[0.06] opacity-60'"
        ></span>
      </span>

      <span class="flex items-center gap-1.5" aria-hidden="true">
        @for (digit of rightDigits(); track $index) {
          <span class="grid grid-cols-5 gap-[2px]">
            @for (bit of digit; track $index) {
              <span
                class="h-[3.5px] w-[3.5px] rounded-full transition-opacity duration-150"
                [class]="bit === '1'
                  ? 'bg-[#ffd166] shadow-[0_0_5px_rgba(255,209,102,0.9)]'
                  : 'bg-white/[0.045]'"
              ></span>
            }
          </span>
        }
      </span>
    </button>
  `,
})
export class LedClock implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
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
