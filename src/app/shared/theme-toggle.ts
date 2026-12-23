import { Component, inject } from '@angular/core';
import { Theme } from '../core/theme';

@Component({
  selector: 'app-theme-toggle',
  template: `
    <button
      type="button"
      class="hover:text-oro-light flex size-11 items-center justify-center"
      aria-label="Tryb nocny"
      [title]="theme.night() ? 'Włącz tryb dzienny' : 'Włącz tryb nocny'"
      [attr.aria-pressed]="theme.night()"
      (click)="theme.toggle()"
    >
      <svg viewBox="0 0 24 24" class="size-6" fill="none" stroke="currentColor" aria-hidden="true">
        @if (theme.night()) {
          <circle cx="12" cy="12" r="4.5" stroke-width="1.8" />
          <path
            d="M12 1.5v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2.100 2.100M17.300 17.300l2.100 2.100M4.600 19.400l2.100-2.100M17.300 6.700l2.100-2.100"
            stroke-width="1.8"
            stroke-linecap="round"
          />
        } @else {
          <path
            d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"
            stroke-width="1.8"
            stroke-linejoin="round"
          />
          <path
            d="M17 3.500l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"
            fill="currentColor"
            stroke="none"
          />
        }
      </svg>
    </button>
  `,
})
export class ThemeToggle {
  protected readonly theme = inject(Theme);
}
