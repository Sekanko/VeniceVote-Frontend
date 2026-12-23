import { Component, computed, input } from '@angular/core';
import type { User } from '../api/models';

/** Medalion: awatar z Discorda albo inicjał. Nazwa stoi obok, więc dla czytników jest niemy. */
@Component({
  selector: 'app-avatar',
  host: {
    'aria-hidden': 'true',
    class:
      'border-oro bg-laguna font-display inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 text-white',
  },
  template: `
    @if (user().avatarUrl; as url) {
      <img [src]="url" alt="" class="size-full object-cover" referrerpolicy="no-referrer" />
    } @else {
      {{ initial() }}
    }
  `,
})
export class Avatar {
  readonly user = input.required<User>();
  protected readonly initial = computed(() => [...this.user().name][0]?.toUpperCase());
}
