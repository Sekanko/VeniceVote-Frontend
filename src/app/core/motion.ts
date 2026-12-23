import { computed, effect, Injectable, signal } from '@angular/core';

const KEY = 'motion';

/** Animacje: domyślnie jak w systemie, a po wyborze na stronie tak, jak wybrano w tej przeglądarce. */
@Injectable({ providedIn: 'root' })
export class Motion {
  private readonly systemReduced = signal(false);
  private readonly choice = signal(stored());

  readonly reduced = computed(() =>
    this.choice() ? this.choice() === 'off' : this.systemReduced(),
  );
  /** Animacje wyłączył system, często bez wiedzy użytkownika, więc warto o tym powiedzieć. */
  readonly undecided = computed(() => this.systemReduced() && !this.choice());

  constructor() {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    this.systemReduced.set(query.matches);
    query.addEventListener('change', ({ matches }) => this.systemReduced.set(matches));
    effect(() => {
      document.documentElement.dataset['motion'] = this.reduced() ? 'off' : 'on'; // dla styles.css
    });
  }

  choose(choice: 'on' | 'off'): void {
    this.choice.set(choice);
    try {
      localStorage.setItem(KEY, choice);
    } catch {
      // Bez pamięci przeglądarki wybór obowiązuje do zamknięcia karty.
    }
  }
}

function stored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
