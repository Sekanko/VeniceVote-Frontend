import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Api, ApiError, messageOf } from '../../api/api';
import type { Poll } from '../../api/models';
import { Session } from '../../core/session';
import { Decline } from '../../shared/decline';
import { mustVote } from '../../shared/poll';
import { ReportLink } from '../../shared/report';
import { RoomView } from '../room/room';
import { Ballot } from './ballot';

/** Jeden adres ankiety: najpierw karta do głosowania, po oddaniu głosu wspólny pokój. */
@Component({
  selector: 'app-poll-page',
  imports: [RouterLink, Ballot, Decline, ReportLink, RoomView],
  template: `
    @if (me() && current(); as poll) {
      @if (voting()) {
        <app-ballot [poll]="poll" [busy]="busy()" [error]="error()" (voted)="vote($event)" />
        @if (poll.owner.id !== me()?.id) {
          <app-decline
            class="mx-auto mt-4 max-w-2xl text-center"
            [poll]="poll"
            (declined)="leave()"
          />
          <app-report-link class="mt-3 block text-center" [poll]="poll.id" />
        }
      } @else {
        <app-room [initial]="poll" (ballotDue)="current.set($event)" />
      }
    } @else if (code() === 'join_first') {
      <section class="sheet mx-auto max-w-xl px-6! py-8! text-center">
        <h1>Głosowanie publiczne</h1>
        <p class="mt-3">Dołącz, żeby zobaczyć pytanie, oddać głos i wejść do wspólnego pokoju.</p>
        @if (error()) {
          <p role="alert" class="text-allarme mt-3 font-semibold">{{ error() }}</p>
        }
        <button type="button" class="btn btn-primary mt-5" [disabled]="busy()" (click)="join()">
          Dołącz do głosowania
        </button>
      </section>
    } @else if (loaded.error(); as error) {
      <section class="sheet mx-auto max-w-xl text-center">
        <h1>{{ title() }}</h1>
        <p class="mt-3">
          {{
            missing()
              ? 'Mogła zostać usunięta albo nikt Cię do niej nie przypisał.'
              : messageOf(error)
          }}
        </p>
        <div class="mt-5 flex flex-wrap justify-center gap-3">
          @if (!code()) {
            <button type="button" class="btn btn-primary" (click)="loaded.reload()">
              Spróbuj ponownie
            </button>
          }
          <a routerLink="/" class="btn">Wróć na pulpit</a>
        </div>
      </section>
    } @else {
      <p role="status">Wczytuję…</p>
    }
  `,
})
export class PollPage {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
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

  protected readonly code = computed(() => {
    const error = this.loaded.error();
    return error instanceof ApiError ? error.code : '';
  });
  protected readonly title = computed(() => {
    if (this.missing()) return 'Nie ma takiej ankiety';
    if (this.code() === 'entries_closed') return 'Zapisy są zamknięte';
    return 'Nie udało się wczytać ankiety';
  });

  protected leave(): void {
    void this.router.navigate(['/']);
  }

  protected async join(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.joinPoll(this.id());
    } catch (error) {
      this.error.set(messageOf(error));
    } finally {
      this.loaded.reload(); // także po błędzie: zapisy mogły się właśnie zamknąć
      this.busy.set(false);
    }
  }

  protected async vote(optionIds: string[]): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      this.current.set(await this.api.vote(this.id(), optionIds));
    } catch (error) {
      this.error.set(messageOf(error));
      if (error instanceof ApiError && [403, 409].includes(error.status)) this.loaded.reload();
    } finally {
      this.busy.set(false);
    }
  }
}
