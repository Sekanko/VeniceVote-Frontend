import { Component, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, messageOf } from '../../api/api';
import { PollCard } from '../../shared/poll-card';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, PollCard],
  host: { '(document:visibilitychange)': 'refresh()' },
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1>Pulpit</h1>
      <a routerLink="/polls/new" class="btn btn-primary">Nowa ankieta</a>
    </div>
    @if (lists.error(); as error) {
      <p role="alert" class="mt-6">
        {{ messageOf(error) }}
        <button type="button" class="btn btn-quiet" (click)="lists.reload()">Odśwież</button>
      </p>
    } @else if (lists.value(); as value) {
      <section class="mt-6" aria-labelledby="assigned">
        <h2 id="assigned">Twoja kolej</h2>
        @if (value.assigned.length) {
          <ul class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (poll of value.assigned; track poll.id) {
              <li><app-poll-card [poll]="poll" [assigned]="true" /></li>
            }
          </ul>
        } @else {
          <p class="mt-2">Nic na Ciebie nie czeka. Nowe ankiety pojawią się tutaj.</p>
        }
        @if (value.moreAssigned) {
          <p class="mt-3">
            To 30 najnowszych. Starsze są w <a routerLink="/history" class="underline">historii</a>.
          </p>
        }
      </section>
      <section class="mt-10" aria-labelledby="owned">
        <h2 id="owned">Twoje otwarte ankiety</h2>
        @if (value.owned.length) {
          <ul class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (poll of value.owned; track poll.id) {
              <li><app-poll-card [poll]="poll" /></li>
            }
          </ul>
        } @else {
          <p class="mt-2">
            Nie masz otwartych ankiet. Zakończone są w
            <a routerLink="/history" class="underline">historii</a>.
          </p>
        }
        @if (value.moreOwned) {
          <p class="mt-3">
            To 30 najnowszych. Starsze są w <a routerLink="/history" class="underline">historii</a>.
          </p>
        }
      </section>
    } @else {
      <p class="mt-6" role="status">Wczytuję…</p>
    }
  `,
})
export class DashboardPage {
  private readonly api = inject(Api);
  protected readonly messageOf = messageOf;
  protected readonly lists = resource({
    loader: async () => {
      const [assigned, owned] = await Promise.all([
        this.api.activePolls('assigned'),
        this.api.activePolls('owned'),
      ]);
      return {
        assigned: assigned.items,
        moreAssigned: !!assigned.nextBefore,
        owned: owned.items,
        moreOwned: !!owned.nextBefore,
      };
    },
  });

  protected refresh(): void {
    if (document.visibilityState === 'visible') this.lists.reload();
  }
}
