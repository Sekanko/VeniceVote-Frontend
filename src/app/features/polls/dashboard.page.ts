import { Component, ElementRef, inject, resource, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Api, messageOf } from '../../api/api';
import type { PollSummary } from '../../api/models';
import { Session } from '../../core/session';
import { Decline } from '../../shared/decline';
import { Hero } from '../../shared/hero';
import { LoadFailure } from '../../shared/load-failure';
import { PollCard } from '../../shared/poll-card';
import { Removals } from '../../shared/removals';
import { ReportLink } from '../../shared/report';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, Decline, Hero, LoadFailure, PollCard, Removals, ReportLink],
  host: { '(document:visibilitychange)': 'refresh()' },
  template: `
    <app-hero>
      <p class="text-oro-light text-xl italic">Witaj, {{ me()?.name }}</p>
      <h1 class="mt-1 text-4xl! sm:text-5xl!">O czym dziś zdecyduje rada?</h1>
      <p class="mt-4 text-xl">
        Zadaj pytanie i zbierz głosy. Ostatnie słowo, jak w dawnej Wenecji, należy do losu.
      </p>
      <div class="mt-7 flex flex-wrap gap-3">
        <a routerLink="/polls/start" class="btn btn-primary border-oro! px-7! text-xl"
          >Rozpocznij głosowanie</a
        >
        <button
          type="button"
          class="btn border-avorio/70! text-avorio! hover:bg-avorio/15! bg-black/25"
          (click)="showPublic()"
        >
          Publiczne głosowania
        </button>
      </div>
    </app-hero>

    <app-removals />
    <p role="status" class="mt-6 empty:hidden">{{ notice() }}</p>
    @if (lists.error(); as error) {
      <app-load-failure class="mt-8" [error]="error" (retry)="lists.reload()" />
    } @else if (lists.value(); as value) {
      <section class="mt-10" aria-labelledby="invitations">
        <h2 id="invitations" #invitations tabindex="-1" class="text-2xl!">Zaproszenia</h2>
        @if (value.invitations.length) {
          <ul class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (poll of value.invitations; track poll.id) {
              <li>
                <app-poll-card [poll]="poll">
                  <a
                    class="btn btn-primary"
                    [routerLink]="['/polls', poll.id]"
                    [attr.aria-label]="'Zagłosuj: ' + poll.title"
                    >Zagłosuj</a
                  >
                  <app-decline [poll]="poll" (declined)="declined(poll)" />
                  <app-report-link
                    class="ml-auto"
                    [poll]="poll.id"
                    [label]="'Zgłoś ankietę: ' + poll.title"
                  />
                </app-poll-card>
              </li>
            }
          </ul>
        } @else {
          <p class="mt-2">Nikt teraz nie czeka na Twój głos. Nowe zaproszenia pojawią się tutaj.</p>
        }
      </section>

      @if (value.ongoing.length) {
        <section class="mt-12" aria-labelledby="ongoing">
          <h2 id="ongoing" class="text-2xl!">Twoje głosowania w toku</h2>
          <ul class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (poll of value.ongoing; track poll.id) {
              <li><app-poll-card [poll]="poll" [assigned]="value.assigned.has(poll.id)" /></li>
            }
          </ul>
        </section>
      }
      @if (value.more) {
        <p class="mt-4">
          To najnowsze głosowania. Starsze są w
          <a routerLink="/history" class="underline">historii</a>.
        </p>
      }

      <section class="mt-12" aria-labelledby="public">
        <h2 id="public" #public tabindex="-1" class="scroll-mt-6 text-2xl!">
          Publiczne głosowania
        </h2>
        @if (joinError()) {
          <p role="alert" class="text-allarme mt-2 font-semibold">{{ joinError() }}</p>
        }
        @if (value.public.length) {
          <p class="text-seppia">Możesz dołączyć, dopóki właściciel nie zablokuje zapisów.</p>
          <ul class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (poll of value.public; track poll.id) {
              <li>
                <app-poll-card [poll]="poll">
                  <button
                    type="button"
                    class="btn"
                    [disabled]="joining()"
                    [attr.aria-label]="'Dołącz: ' + poll.title"
                    (click)="join(poll)"
                  >
                    Dołącz
                  </button>
                  <app-report-link
                    class="ml-auto"
                    [poll]="poll.id"
                    [label]="'Zgłoś ankietę: ' + poll.title"
                  />
                </app-poll-card>
              </li>
            }
          </ul>
          @if (value.morePublic) {
            <p class="mt-4">To 30 najnowszych publicznych głosowań.</p>
          }
        } @else {
          <p class="mt-2">Nie ma teraz głosowania, do którego można dołączyć. Rozpocznij własne.</p>
        }
      </section>
    } @else {
      <p class="mt-8" role="status">Wczytuję…</p>
    }
  `,
})
export class DashboardPage {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly me = inject(Session).user;
  private readonly invitations = viewChild<ElementRef<HTMLElement>>('invitations');
  private readonly public = viewChild<ElementRef<HTMLElement>>('public');

  protected readonly notice = signal('');
  protected readonly joining = signal(false);
  protected readonly joinError = signal('');
  protected readonly lists = resource({
    loader: async () => {
      const [assigned, owned, open] = await Promise.all([
        this.api.activePolls('assigned'),
        this.api.activePolls('owned'),
        this.api.activePolls('public'),
      ]);
      const foreign = assigned.items.filter((p) => p.owner.id !== this.me()?.id);
      const waiting = (p: PollSummary) => p.status === 'voting' && !p.hasVoted;
      return {
        invitations: foreign.filter(waiting),
        ongoing: [...owned.items, ...foreign.filter((p) => !waiting(p))].sort(
          (a, b) => b.createdAt - a.createdAt,
        ),
        assigned: new Set(assigned.items.map((p) => p.id)),
        more: !!assigned.nextBefore || !!owned.nextBefore,
        public: open.items,
        morePublic: !!open.nextBefore,
      };
    },
  });

  protected refresh(): void {
    if (document.visibilityState === 'visible') this.lists.reload();
  }

  protected showPublic(): void {
    const heading = this.public()?.nativeElement;
    heading?.scrollIntoView();
    heading?.focus({ preventScroll: true });
  }

  protected declined(poll: PollSummary): void {
    this.notice.set(`Odrzucono zaproszenie: ${poll.title}.`);
    this.invitations()?.nativeElement.focus();
    this.lists.reload();
  }

  protected async join(poll: PollSummary): Promise<void> {
    this.joining.set(true);
    this.joinError.set('');
    try {
      await this.api.joinPoll(poll.id);
      await this.router.navigate(['/polls', poll.id]);
    } catch (error) {
      this.joinError.set(`${poll.title}: ${messageOf(error)}`);
      this.lists.reload();
    } finally {
      this.joining.set(false);
    }
  }
}
