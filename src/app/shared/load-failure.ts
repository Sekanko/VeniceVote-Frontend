import { Component, computed, input, output } from '@angular/core';
import { messageOf } from '../api/api';

/** Zamiast „Wczytuję…”, gdy danych nie udało się pobrać. */
@Component({
  selector: 'app-load-failure',
  host: { class: 'block' },
  template: `
    <p role="alert" class="text-allarme font-semibold">{{ message() }}</p>
    <button type="button" class="btn mt-3" (click)="retry.emit()">Spróbuj ponownie</button>
  `,
})
export class LoadFailure {
  readonly error = input.required<unknown>();
  readonly retry = output<void>();
  protected readonly message = computed(() => messageOf(this.error()));
}
