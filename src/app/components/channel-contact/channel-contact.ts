import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild} from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {CONTACT_EMAIL, ContactResponse, EMAIL_PATTERN, LIMITS, SCOPES, TIMELINES} from '../../data/contact';
import {CrtState} from '../../services/crt-state';
import {Icon} from '../icon/icon';

type Failure = 'errUnavailable' | 'errRate' | 'errNetwork';

@Component({
  selector: 'app-channel-contact',
  imports: [Icon, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="channel" data-ground="ember">
      @if (sent(); as receipt) {
        <div class="sent" role="status">
          <h1 class="display">{{ state.copy.contact.sentTitle }}</h1>
          <p>{{ state.copy.contact.sentBody }} <b>{{ receipt.email }}</b></p>
          <p>{{ state.copy.contact.reference }}: <b>{{ receipt.reference }}</b></p>
          <button type="button" class="action" (click)="reset()">{{ state.copy.contact.again }}</button>
        </div>
      } @else {
        <h1 class="display">{{ state.copy.contact.title }}</h1>
        <form #formEl [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="field">
            <label for="name">{{ state.copy.contact.name }}</label>
            <input id="name" type="text" autocomplete="name" formControlName="name" [attr.aria-invalid]="invalid('name')" aria-describedby="name-error" />
            <p id="name-error" class="error">@if (invalid('name')) {{{ state.copy.contact.errName }}}</p>
          </div>
          <div class="field">
            <label for="email">{{ state.copy.contact.email }}</label>
            <input id="email" type="email" autocomplete="email" formControlName="email" [attr.aria-invalid]="invalid('email')" aria-describedby="email-error" />
            <p id="email-error" class="error">@if (invalid('email')) {{{ state.copy.contact.errEmail }}}</p>
          </div>
          <fieldset>
            <legend>{{ state.copy.contact.scope }}</legend>
            @for (scope of scopes; track scope) {
              <label class="choice"><input type="radio" formControlName="scope" [value]="scope" /><span>{{ state.copy.contact.scopes[scope] }}</span></label>
            }
          </fieldset>
          <fieldset>
            <legend>{{ state.copy.contact.timeline }}</legend>
            @for (time of timelines; track time) {
              <label class="choice"><input type="radio" formControlName="timeline" [value]="time" /><span>{{ state.copy.contact.timelines[time] }}</span></label>
            }
          </fieldset>
          <div class="field wide">
            <label for="message">{{ state.copy.contact.message }}</label>
            <p id="message-hint" class="soft">{{ state.copy.contact.messageHint }}</p>
            <div class="sheet">
              <textarea id="message" rows="5" [attr.maxlength]="limit" formControlName="message" [attr.aria-invalid]="invalid('message')" aria-describedby="message-hint message-error"></textarea>
              <span aria-hidden="true">{{ form.controls.message.value.length }} / {{ limit }}</span>
            </div>
            <p id="message-error" class="error">@if (invalid('message')) {{{ state.copy.contact.errMessage }}}</p>
          </div>

          <div class="wide" role="alert">
            @if (failure(); as reason) {
              <div class="failure">
                <p>{{ state.copy.contact[reason] }}</p>
                @if (reason !== 'errRate') {
                  <a class="text-link" [href]="mailto()">{{ state.copy.contact.openEmail }}</a>
                }
              </div>
            }
          </div>

          <div class="wide end">
            <button type="submit" class="action" [disabled]="sending()">
              {{ sending() ? state.copy.contact.sending : state.copy.contact.send }}<app-icon name="arrow" />
            </button>
            <p>
              {{ state.copy.contact.orEmail }}
              <a [href]="'mailto:' + email">{{ email }}</a>
              <button type="button" class="copy" (click)="copyEmail()" [attr.aria-label]="copied() ? state.copy.contact.copied : state.copy.contact.copy">
                <app-icon [name]="copied() ? 'check' : 'copy'" />
              </button>
            </p>
          </div>
        </form>
      }
    </section>
  `,
  styles: `
    :host { display: block; min-height: 100%; }
    h1 { margin-bottom: clamp(1.75rem, 4.5cqw, 3rem); font-size: clamp(2.5rem, 9cqw, 6rem); font-stretch: 100%; }
    form { --sheet: #ff9f63; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem clamp(1.5rem, 5cqw, 4rem); }
    .wide { grid-column: 1 / -1; }
    .field label, legend { font-weight: 750; }
    /* A field is the orange of the channel, two tones lighter, with the outline of the choices below it. */
    .field input, .sheet { border-radius: var(--radius-control); background: var(--sheet); box-shadow: inset 0 0 0 2px var(--ink), inset 0 4px 5px -1px rgb(90 25 0 / 0.3); color: var(--ink); caret-color: var(--ink); transition: background 160ms, box-shadow 160ms; }
    .field input { display: block; width: 100%; height: 54px; margin-top: 0.375rem; padding: 0 1rem; }
    .field input, textarea { font-size: 1.1875rem; font-weight: 500; }
    .field input:hover, .sheet:hover { background: #ffaa75; }
    .field input:focus, .sheet:focus-within { outline: none; background: #ffb688; box-shadow: inset 0 0 0 2px var(--ink), 0 0 0 3px var(--bone); }
    /* Browsers paint filled-in fields white or blue. */
    .field input:autofill { -webkit-text-fill-color: var(--ink); caret-color: var(--ink); box-shadow: inset 0 0 0 2px var(--ink), inset 0 0 0 40px var(--sheet); }
    /* The rules show how much room there is, and scroll with the text. */
    .sheet { --line: 2.125rem; position: relative; margin-top: 0.625rem; padding-bottom: 2rem; }
    textarea { display: block; width: 100%; min-height: calc(var(--line) * 5 + 0.5rem); max-height: 70cqh; padding: 0.5rem 1rem 0; resize: none; field-sizing: content; line-height: var(--line); background: repeating-linear-gradient(transparent 0 calc(var(--line) - 1px), rgb(23 18 15 / 0.2) calc(var(--line) - 1px) var(--line)) 0 0.5rem local; }
    textarea:focus { outline: none; }
    .sheet span { position: absolute; right: 1rem; bottom: 0.5rem; font-size: 0.8125rem; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--on-screen-soft); pointer-events: none; }
    .error { min-height: 1.6em; padding-top: 0.25rem; font-size: 0.9375rem; font-weight: 750; }

    fieldset { display: flex; flex-wrap: wrap; align-content: flex-start; gap: 0.5rem; margin-bottom: 1.25rem; }
    legend { margin-bottom: 0.5rem; }
    .choice { position: relative; cursor: pointer; }
    .choice input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
    .choice span { display: flex; align-items: center; min-height: 44px; padding: 0 0.875rem; border: 2px solid var(--on-screen); border-radius: var(--radius-control); font-weight: 600; transition: background 140ms; }
    .choice:hover span { background: rgb(255 255 255 / 0.18); }
    .choice input:checked + span { background: var(--sheet); box-shadow: inset 0 0 0 1.5px var(--on-screen); }
    .choice input:focus-visible + span { outline: 3px solid var(--bone); outline-offset: 2px; }

    .failure { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.25rem 2rem; margin-bottom: 1rem; padding: 0.75rem 1.25rem; background: var(--ink); color: var(--bone); --focus: var(--bone); }
    .failure p { max-width: 52ch; }
    .end { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 2rem; }
    .end p { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.5rem; font-weight: 500; }
    .end a { font-weight: 750; text-decoration: underline; text-underline-offset: 4px; }
    .copy { display: grid; place-items: center; width: 44px; height: 44px; border-radius: var(--radius-control); }
    .copy:hover { background: rgb(255 255 255 / 0.18); }
    .sent { display: grid; align-content: center; justify-items: start; gap: 0.75rem; min-height: 80cqh; font-size: 1.1875rem; }
    .sent h1 { margin-bottom: 0.5rem; }
    .sent .action { margin-top: 1rem; font-size: 1rem; }

    @container tube (max-width: 620px) { form { grid-template-columns: minmax(0, 1fr); } }
  `,
})
export class ChannelContact {
  private readonly http = inject(HttpClient);
  private readonly formEl = viewChild<ElementRef<HTMLFormElement>>('formEl');
  readonly state = inject(CrtState);

  readonly email = CONTACT_EMAIL;
  readonly limit = LIMITS.message;
  readonly scopes = SCOPES;
  readonly timelines = TIMELINES;

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(LIMITS.nameMin), Validators.maxLength(LIMITS.name)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(EMAIL_PATTERN), Validators.maxLength(LIMITS.email)],
    }),
    scope: new FormControl<(typeof SCOPES)[number]>('website', {nonNullable: true}),
    timeline: new FormControl<(typeof TIMELINES)[number]>('quarter', {nonNullable: true}),
    message: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(LIMITS.messageMin), Validators.maxLength(LIMITS.message)],
    }),
  });

  readonly sending = signal(false);
  readonly failure = signal<Failure | null>(null);
  readonly sent = signal<{reference: string; email: string} | null>(null);
  readonly copied = signal(false);

  invalid(field: 'name' | 'email' | 'message'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched && (control.dirty || this.attempted);
  }
  private attempted = false;

  submit(): void {
    this.failure.set(null);
    this.attempted = true;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const first = (['name', 'email', 'message'] as const).find((field) => this.form.controls[field].invalid);
      this.formEl()?.nativeElement.querySelector<HTMLElement>(`#${first}`)?.focus();
      return;
    }

    this.sending.set(true);
    const payload = this.form.getRawValue();
    this.http.post<ContactResponse>('/api/contact', payload).subscribe({
      next: ({reference}) => {
        this.sending.set(false);
        this.sent.set({reference, email: payload.email});
        this.state.pulseAudio(0.7, 280);
      },
      error: (error: HttpErrorResponse) => {
        this.sending.set(false);
        this.failure.set(error.status === 429 ? 'errRate' : error.status >= 500 ? 'errUnavailable' : 'errNetwork');
      },
    });
  }

  mailto(): string {
    const {name, email, scope, timeline, message} = this.form.getRawValue();
    const t = this.state.copy.contact;
    const body = [message, '', `${name} <${email}>`, `${t.scope}: ${t.scopes[scope]}`, `${t.timeline}: ${t.timelines[timeline]}`];
    return `mailto:${this.email}?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(body.join('\n'))}`;
  }

  reset(): void {
    this.sent.set(null);
    this.attempted = false;
    this.form.reset();
  }

  async copyEmail(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.email);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    } catch {
      this.copied.set(false);
    }
  }
}
