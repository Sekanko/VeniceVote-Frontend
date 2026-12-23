import { Injectable, signal } from '@angular/core';

/** Adres, którego nie udało się otworzyć, np. bo serwer akurat się restartuje. */
@Injectable({ providedIn: 'root' })
export class NavigationFailure {
  readonly url = signal('');
}
