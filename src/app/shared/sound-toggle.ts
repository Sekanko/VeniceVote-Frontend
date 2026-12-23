import { Component, inject } from '@angular/core';
import { Sound } from '../core/sound';

@Component({
  selector: 'app-sound-toggle',
  template: `
    <button
      type="button"
      class="hover:text-oro-light flex size-11 items-center justify-center"
      aria-label="Dźwięki"
      [title]="sound.muted() ? 'Włącz dźwięki' : 'Wycisz dźwięki'"
      [attr.aria-pressed]="!sound.muted()"
      (click)="sound.toggle()"
    >
      <svg
        viewBox="0 0 24 24"
        class="size-6"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M3.5 9.500v5h3.500l5 4.500v-14l-5 4.500z" />
        @if (sound.muted()) {
          <path d="M16 9.500l5 5M21 9.500l-5 5" />
        } @else {
          <path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.300a8 8 0 0 1 0 11.400" />
        }
      </svg>
    </button>
  `,
})
export class SoundToggle {
  protected readonly sound = inject(Sound);
}
