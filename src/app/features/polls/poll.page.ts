import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, ApiError, messageOf } from '../../api/api';
import type { Poll } from '../../api/models';
import { Session } from '../../core/session';
import { mustVote } from '../../shared/poll';
import { RoomView } from '../room/room';
import { Ballot } from './ballot';

/** Jeden adres ankiety: najpierw karta do głosowania, po oddaniu głosu wspólny pokój. */
@Component({
  selector: 'app-poll-page',
  imports: [RouterLink, Ballot, RoomView],
  template: `
    @if (me() && current(); as poll) {
      @if (voting()) {
        <app-ballot [poll]="poll" [busy]="busy()" [error]="error()" (voted)="vote($event)" />
      } @else {
        <app-room [initial]="poll" (ballotDue)="current.set($event)" />
      }
    } @else if (loaded.error(); as error) {
      <section class="sheet mx-auto max-w-xl text-center">
        <h1>{{ missing() ? 'Nie ma takiej ankiety' : 'Nie udało się wczytać ankiety' }}</h1>
        <p class="mt-3">
          {{
            missing()
              ? 'Mogła zostać usunięta albo nikt Cię do niej nie przypisał.'
              : messageOf(error)
          }}
        </p>
        <a routerLink="/" class="btn mt-5">Wróć na pulpit</a>
      </section>
    } @else {
      <p role="status">Wczytuję…</p>
    }
  `,
})
export class PollPage {
  private readonly api = inject(Api);
  protected readonly me = inject(Session).user;
  readonly id = input.required<string>();

  protected readonly messageOf = messageOf;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly loaded = resource({
    params: () => this.id(),
    loader: ({ params }) => this.api.poll(params),
  });
  protected readonly current = linkedSignal<Poll | undefined>(() =>
    this.loaded.hasValue() ? this.loaded.value() : undefined,
  );
  protected readonly voting = computed(() => {
    const poll = this.current();
    const me = this.me();
    return !!poll && !!me && mustVote(poll, me.id);
  });
  protected readonly missing = computed(() => {
    const error = this.loaded.error();
    return error instanceof ApiError && error.status === 404;
  });

  protected async vote(optionIds: string[]): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      this.current.set(await this.api.vote(this.id(), optionIds));
    } catch (error) {
      this.error.set(messageOf(error));
      if (error instanceof ApiError && error.status === 409) this.loaded.reload();
    } finally {
      this.busy.set(false);
    }
  }
}
