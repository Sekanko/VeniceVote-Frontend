import { effect, Injectable, signal } from '@angular/core';

const KEY = 'theme';

/** Tryb nocny: domyślnie jak w systemie, a po użyciu przełącznika tak, jak wybrano w tej przeglądarce. */
@Injectable({ providedIn: 'root' })
export class Theme {
  /** Wartość początkową ustawia public/theme.js, zanim wczyta się aplikacja. */
  readonly night = signal(document.documentElement.dataset['theme'] === 'night');

  constructor() {
    effect(() => {
      const root = document.documentElement;
      root.dataset['theme'] = this.night() ? 'night' : 'day';
      const header = getComputedStyle(root).getPropertyValue('--color-portico').trim();
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', header);
    });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ({ matches }) => {
      if (!this.chosen()) this.night.set(matches);
    });
  }

  toggle(): void {
    this.night.update((night) => !night);
    try {
      localStorage.setItem(KEY, this.night() ? 'night' : 'day');
    } catch {
      // Bez pamięci przeglądarki wybór obowiązuje do zamknięcia karty.
    }
  }

  private chosen(): boolean {
    try {
      return !!localStorage.getItem(KEY);
    } catch {
      return false;
    }
  }
}
