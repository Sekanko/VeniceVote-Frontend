import { Component, inject, signal } from '@angular/core';
import { Api, messageOf } from '../../api/api';
import type { PollSummary } from '../../api/models';
import { PollCard } from '../../shared/poll-card';

type Scope = 'owned' | 'assigned';

@Component({
  selector: 'app-history-page',
  imports: [PollCard],
  template: `
    <h1>Historia</h1>
    <div class="mt-4 flex flex-wrap gap-2" role="group" aria-label="Które ankiety">
      @for (tab of tabs; track tab.scope) {
        <button
          type="button"
          class="chip"
          [attr.aria-pressed]="scope() === tab.scope"
          (click)="show(tab.scope)"
        >
          {{ tab.label }}
        </button>
      }
    </div>
    <ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      @for (poll of items(); track poll.id) {
        <li><app-poll-card [poll]="poll" [assigned]="scope() === 'assigned'" /></li>
      }
    </ul>
    @if (error()) {
      <p role="alert" class="mt-4">{{ error() }}</p>
    }
    @if (loading()) {
      <p role="status" class="mt-4">Wczytuję…</p>
    } @else if (more() || error()) {
      <button type="button" class="btn mt-6" (click)="load()">Pokaż więcej</button>
    } @else if (!items().length) {
      <p>
        {{
          scope() === 'owned'
            ? 'Nie masz jeszcze żadnej ankiety.'
            : 'Nikt nie przypisał Cię jeszcze do ankiety.'
        }}
      </p>
    }
  `,
})
export class HistoryPage {
  private readonly api = inject(Api);
  protected readonly tabs: { scope: Scope; label: string }[] = [
    { scope: 'owned', label: 'Moje ankiety' },
    { scope: 'assigned', label: 'Ankiety, w których głosuję' },
  ];
  protected readonly scope = signal<Scope>('owned');
  protected readonly items = signal<PollSummary[]>([]);
  protected readonly more = signal<string | undefined>(undefined);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  /** Numer ostatniego wczytywania; odpowiedzi na starsze pomijamy. */
  private request = 0;

  constructor() {
    void this.load();
  }

  protected show(scope: Scope): void {
    if (scope === this.scope()) return;
    this.scope.set(scope);
    this.items.set([]);
    this.more.set(undefined);
    void this.load();
  }

  protected async load(): Promise<void> {
    const request = ++this.request;
    this.loading.set(true);
    this.error.set('');
    try {
      const page = await this.api.polls(this.scope(), this.more());
      if (request !== this.request) return;
      this.items.update((items) => [...items, ...page.items]);
      this.more.set(page.nextBefore);
    } catch (error) {
      if (request === this.request) this.error.set(messageOf(error));
    } finally {
      if (request === this.request) this.loading.set(false);
    }
  }
}
