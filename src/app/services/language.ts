import {DOCUMENT, isPlatformBrowser} from '@angular/common';
import {Injectable, PLATFORM_ID, REQUEST, inject, signal} from '@angular/core';
import {Lang} from '../data/copy';

const COOKIE = /(?:^|;\s*)lang=(en|tr)(?:;|$)/;

/** Resolves the visitor's language once, identically on the server and in the browser. */
@Injectable({providedIn: 'root'})
export class Language {
  private readonly document = inject(DOCUMENT);
  private readonly request = inject(REQUEST, {optional: true});
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly current = signal<Lang>(this.detect());

  constructor() {
    this.document.documentElement.lang = this.current();
    if (!this.isBrowser) this.document.documentElement.setAttribute('data-ssr', '');
  }

  set(lang: Lang): void {
    this.current.set(lang);
    this.document.documentElement.lang = lang;
    if (this.isBrowser) {
      this.document.cookie = `lang=${lang}; path=/; max-age=31536000; samesite=lax`;
    }
  }

  private detect(): Lang {
    if (!this.isBrowser) {
      const saved = COOKIE.exec(this.request?.headers.get('cookie') ?? '')?.[1];
      return (saved as Lang) ?? this.fromTag(this.request?.headers.get('accept-language'));
    }
    const saved = COOKIE.exec(this.document.cookie)?.[1];
    if (saved) return saved as Lang;
    const root = this.document.documentElement;
    return this.fromTag(root.hasAttribute('data-ssr') ? root.lang : navigator.language);
  }

  private fromTag(tag: string | null | undefined): Lang {
    return tag?.trim().toLowerCase().startsWith('tr') ? 'tr' : 'en';
  }
}
