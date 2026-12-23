import { afterNextRender, Directive, ElementRef, inject, Injector } from '@angular/core';

/** Przenosi fokus po najbliższym odświeżeniu widoku, gdy element, który go miał, zniknął. */
export function focusLater(id: string, injector: Injector): void {
  afterNextRender(() => document.getElementById(id)?.focus(), { injector });
}

/** Zabiera fokus przy pojawieniu się, np. pytanie o potwierdzenie albo nagłówek nowego widoku. */
@Directive({ selector: '[appFocusOnShow]', host: { tabindex: '-1' } })
export class FocusOnShow {
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => element.focus());
  }
}
