import { Component, computed, input } from '@angular/core';
import type { User } from '../api/models';

/** Złoty dukat: awatar z Discorda albo inicjał. Nazwa stoi obok, więc dla czytników jest niemy. */
@Component({
  selector: 'app-avatar',
  host: {
    'aria-hidden': 'true',
    class:
      'ducat font-display inline-flex size-9 shrink-0 items-center justify-center rounded-full',
  },
  template: `
    @if (user().avatarUrl; as url) {
      <img
        [src]="url"
        alt=""
        class="size-full rounded-full object-cover"
        referrerpolicy="no-referrer"
      />
    } @else {
      {{ initial() }}
    }
  `,
})
export class Avatar {
  readonly user = input.required<User>();
  protected readonly initial = computed(() => [...this.user().name][0]?.toUpperCase());
}
