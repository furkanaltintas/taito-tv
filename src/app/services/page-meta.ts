import {DOCUMENT} from '@angular/common';
import {Injectable, REQUEST_CONTEXT, inject} from '@angular/core';
import {Meta, Title} from '@angular/platform-browser';

@Injectable({providedIn: 'root'})
export class PageMeta {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly context = inject(REQUEST_CONTEXT, {optional: true}) as {origin?: string} | null;

  update(page: {title: string; description: string; path: string; image: string; found: boolean}): void {
    const origin = this.context?.origin ?? this.document.location.origin;
    const url = origin + page.path;

    this.title.setTitle(page.title);
    this.meta.updateTag({name: 'description', content: page.description});
    this.meta.updateTag({name: 'robots', content: page.found ? 'index, follow' : 'noindex'});
    this.meta.updateTag({property: 'og:title', content: page.title});
    this.meta.updateTag({property: 'og:description', content: page.description});
    this.meta.updateTag({property: 'og:url', content: url});
    this.meta.updateTag({property: 'og:image', content: origin + page.image});

    let canonical = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.rel = 'canonical';
      this.document.head.appendChild(canonical);
    }
    canonical.href = url;
  }
}
