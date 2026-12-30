import {HttpClient} from '@angular/common/http';
import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import {CrtState} from '../../services/crt-state';

interface ContactApiResponse {
  ok: boolean;
  reference?: string;
  error?: string;
}

@Component({
  selector: 'app-channel-contact',
  imports: [ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-label="Studio contact channel"
      class="flex min-h-full flex-col gap-6 bg-[#100d0c] p-6 sm:p-8"
    >
      <div class="border-b border-white/10 pb-5">
        <p class="font-mono text-xs text-[#ff6f4d]">{{ state.copy().contact.kicker }}</p>
        <h2 class="text-balance mt-1 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          {{ state.copy().contact.title }}
        </h2>
      </div>

      <div class="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <!-- Form Column -->
        <div class="lg:col-span-7">
          @if (receiptRef(); as ref) {
            <div class="rounded-xl border border-[#3fd09d]/35 bg-[#0c1a16] p-6">
              <div class="flex items-center gap-2 text-[#3fd09d]">
                <mat-icon class="text-[22px]">check_circle</mat-icon>
                <h3 class="font-display text-lg font-bold text-white">{{ state.copy().contact.receivedTitle }}</h3>
              </div>
              <p class="mt-2 text-sm leading-relaxed text-slate-300">
                {{ state.copy().contact.receivedBody }}
              </p>
              <p class="mt-4 font-mono text-xs tabular-nums text-slate-400">
                {{ state.copy().contact.reference }} · <span class="text-slate-100">{{ ref }}</span>
              </p>
              <button
                type="button"
                (click)="resetForm()"
                class="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-medium text-white hover:bg-white/10"
              >
                <mat-icon class="text-[16px]">edit</mat-icon>
                <span>{{ state.copy().contact.sendAnother }}</span>
              </button>
            </div>
          } @else {
            <form
              [formGroup]="contactForm"
              (ngSubmit)="submit()"
              novalidate
              class="space-y-4"
            >
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label for="contact-name" class="mb-1.5 block text-xs font-medium text-slate-200">
                    {{ state.copy().contact.name }}
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    formControlName="name"
                    autocomplete="name"
                    placeholder="Kenji Takahashi"
                    class="w-full rounded-lg border border-white/12 bg-[#171312] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#ff5a36] focus:outline-none"
                  />
                  @if (showError('name')) {
                    <p class="mt-1 text-xs text-[#ff8a6d]">{{ state.copy().contact.errName }}</p>
                  }
                </div>

                <div>
                  <label for="contact-email" class="mb-1.5 block text-xs font-medium text-slate-200">
                    {{ state.copy().contact.email }}
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    formControlName="email"
                    autocomplete="email"
                    placeholder="name@studio.com"
                    class="w-full rounded-lg border border-white/12 bg-[#171312] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#ff5a36] focus:outline-none"
                  />
                  @if (showError('email')) {
                    <p class="mt-1 text-xs text-[#ff8a6d]">{{ state.copy().contact.errEmail }}</p>
                  }
                </div>
              </div>

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label for="contact-scope" class="mb-1.5 block text-xs font-medium text-slate-200">
                    {{ state.copy().contact.scope }}
                  </label>
                  <select
                    id="contact-scope"
                    formControlName="scope"
                    class="w-full rounded-lg border border-white/12 bg-[#171312] px-3.5 py-2.5 text-sm text-white focus:border-[#ff5a36] focus:outline-none"
                  >
                    @for (option of scopes; track option) {
                      <option [value]="option">{{ option }}</option>
                    }
                  </select>
                </div>

                <div>
                  <label for="contact-timeline" class="mb-1.5 block text-xs font-medium text-slate-200">
                    {{ state.copy().contact.timeline }}
                  </label>
                  <select
                    id="contact-timeline"
                    formControlName="timeline"
                    class="w-full rounded-lg border border-white/12 bg-[#171312] px-3.5 py-2.5 text-sm text-white focus:border-[#ff5a36] focus:outline-none"
                  >
                    <option value="Q1 2027">Q1 2027</option>
                    <option value="Q2 2027">Q2 2027</option>
                    <option value="Flexible">{{ state.copy().contact.flexible }}</option>
                  </select>
                </div>
              </div>

              <div>
                <label for="contact-message" class="mb-1.5 block text-xs font-medium text-slate-200">
                  {{ state.copy().contact.brief }}
                </label>
                <textarea
                  id="contact-message"
                  formControlName="message"
                  rows="3"
                  [placeholder]="state.copy().contact.briefPlaceholder"
                  class="w-full resize-y rounded-lg border border-white/12 bg-[#171312] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#ff5a36] focus:outline-none"
                ></textarea>
                @if (showError('message')) {
                  <p class="mt-1 text-xs text-[#ff8a6d]">{{ state.copy().contact.errMessage }}</p>
                }
              </div>

              @if (serverError(); as err) {
                <p role="alert" class="rounded-lg border border-[#ff5a36]/40 bg-[#ff5a36]/10 px-3.5 py-2.5 text-xs text-[#ffb09c]">
                  {{ err }}
                </p>
              }

              <button
                type="submit"
                [disabled]="submitting()"
                class="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#ff5a36] px-5 py-2.5 text-sm font-semibold text-[#110a08] transition-colors hover:bg-[#ff7252] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <mat-icon class="text-[18px]">send</mat-icon>
                <span>{{ submitting() ? state.copy().contact.sending : state.copy().contact.send }}</span>
              </button>
            </form>
          }
        </div>

        <!-- Direct Contact & Links Column -->
        <aside class="flex flex-col justify-between gap-6 border-t border-white/10 pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <div class="space-y-4">
            <div>
              <p class="font-mono text-[11px] text-slate-400">{{ state.copy().contact.directEmail }}</p>
              <div class="mt-1 flex flex-wrap items-center gap-2">
                <a
                  href="mailto:hello@taito.studio"
                  class="font-display text-lg font-bold text-white hover:text-[#ff7d5e]"
                >
                  hello@taito.studio
                </a>
                <button
                  type="button"
                  (click)="copyEmail()"
                  class="inline-flex min-h-8 items-center gap-1 rounded border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <mat-icon class="text-[14px]">{{ copied() ? 'check' : 'content_copy' }}</mat-icon>
                  <span>{{ copied() ? state.copy().contact.copied : state.copy().contact.copy }}</span>
                </button>
              </div>
            </div>

            <div>
              <p class="font-mono text-[11px] text-slate-400">{{ state.copy().contact.studios }}</p>
              <p class="mt-1 text-sm text-slate-200">Shibuya-ku, Tokyo · JST (UTC+9)</p>
              <p class="text-sm text-slate-300">Kreis 4, Zurich · CET (UTC+1)</p>
            </div>
          </div>

          <div class="border-t border-white/10 pt-5">
            <p class="font-mono text-[11px] text-slate-400">{{ state.copy().contact.elsewhere }}</p>
            <ul class="mt-2.5 space-y-2 text-sm">
              <li>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 text-slate-200 hover:text-[#ff7d5e]"
                >
                  <span>GitHub</span>
                  <mat-icon class="text-[15px]">north_east</mat-icon>
                </a>
              </li>
              <li>
                <a
                  href="https://www.are.na"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 text-slate-200 hover:text-[#ff7d5e]"
                >
                  <span>Are.na</span>
                  <mat-icon class="text-[15px]">north_east</mat-icon>
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 text-slate-200 hover:text-[#ff7d5e]"
                >
                  <span>LinkedIn</span>
                  <mat-icon class="text-[15px]">north_east</mat-icon>
                </a>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </section>
  `,
})
export class ChannelContact {
  private readonly http = inject(HttpClient);
  readonly state = inject(CrtState);

  readonly scopes = [
    'Interactive Website',
    'Brand & Motion System',
    'Hardware / Product UI',
    'Creative Direction',
  ];

  readonly contactForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(80)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(120)],
    }),
    scope: new FormControl('Interactive Website', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    timeline: new FormControl('Q1 2027', {nonNullable: true}),
    message: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(12), Validators.maxLength(1500)],
    }),
  });

  readonly submitting = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly receiptRef = signal<string | null>(null);
  readonly copied = signal(false);

  showError(field: 'name' | 'email' | 'message'): boolean {
    const control = this.contactForm.controls[field];
    return control.invalid && (control.dirty || control.touched);
  }

  submit(): void {
    this.serverError.set(null);
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const payload = this.contactForm.getRawValue();

    this.http.post<ContactApiResponse>('/api/contact', payload).subscribe({
      next: (res) => {
        this.submitting.set(false);
        if (res.ok && res.reference) {
          this.receiptRef.set(res.reference);
          this.state.pulseAudio(0.7, 280);
        } else {
          this.serverError.set(res.error ?? 'Could not submit inquiry. Please try again.');
        }
      },
      error: (err) => {
        this.submitting.set(false);
        const msg = err?.error?.error ?? 'Network error while sending message. Please email hello@taito.studio directly.';
        this.serverError.set(msg);
      },
    });
  }

  resetForm(): void {
    this.receiptRef.set(null);
    this.serverError.set(null);
    this.contactForm.reset({
      name: '',
      email: '',
      scope: 'Interactive Website',
      timeline: 'Q1 2027',
      message: '',
    });
  }

  async copyEmail(): Promise<void> {
    try {
      await navigator.clipboard.writeText('hello@taito.studio');
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    } catch {
      this.copied.set(false);
    }
  }
}
