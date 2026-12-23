import { effect, Injectable, signal } from '@angular/core';

const KEY = 'theme';

/** Tryb nocny: domyślnie jak w systemie, a po użyciu przełącznika tak, jak wybrano w tej przeglądarce. */
@Injectable({ providedIn: 'root' })
export class Theme {
  /** Wartość początkową ustawia public/theme.js, zanim wczyta się aplikacja. */
  readonly night = signal(document.documentElement.dataset['theme'] === 'night');

  constructor() {
    effect(() => {
      const night = this.night();
      document.documentElement.dataset['theme'] = night ? 'night' : 'day';
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', night ? '#080e1c' : '#5a1220'); // barwy portico ze styles.css
    });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ({ matches }) => {
      if (!this.chosen()) this.night.set(matches);
    });
  }

  toggle(): void {
    const night = !this.night();
    this.night.set(night);
    try {
      localStorage.setItem(KEY, night ? 'night' : 'day');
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
