import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { PollSummary } from '../api/models';
import { describeTurnout, formatDate } from './poll';

@Component({
  selector: 'app-poll-card',
  imports: [RouterLink],
  template: `
    <article class="sheet hover:border-porpora flex h-full flex-col gap-3">
      <a [routerLink]="['/polls', poll().id]" class="flex grow flex-col gap-1">
        <span class="font-display text-lg leading-snug wrap-anywhere">{{ poll().title }}</span>
        <span class="text-seppia">{{ poll().owner.name }}, {{ date() }}</span>
        <span class="mt-auto pt-2 font-semibold" [class.text-porpora]="needsMe()">{{
          state()
        }}</span>
        @if (turnout(); as text) {
          <span class="text-seppia">Frekwencja: {{ text }}</span>
        }
      </a>
      <div class="flex flex-wrap items-center gap-2 empty:hidden"><ng-content /></div>
    </article>
  `,
})
export class PollCard {
  readonly poll = input.required<PollSummary>();
  /** Czy karta jest na liście ankiet przypisanych do mnie. */
  readonly assigned = input(false);

  protected readonly date = computed(() => formatDate(this.poll().createdAt));
  protected readonly needsMe = computed(
    () => this.assigned() && this.poll().status === 'voting' && !this.poll().hasVoted,
  );
  /** Dopiero po głosowaniu: wcześniej ważniejsze jest, na ile głosów jeszcze czekamy. */
  protected readonly turnout = computed(() => {
    const { status, voteCount, eligibleCount } = this.poll();
    return status === 'closed' || status === 'finished'
      ? describeTurnout(voteCount, eligibleCount)
      : '';
  });
  protected readonly state = computed(() => {
    const p = this.poll();
    switch (p.status) {
      case 'cancelled':
        return 'Anulowana';
      case 'finished':
        return p.winner ? `Wygrało: ${p.winner}` : 'Koło się kręci';
      case 'closed':
        return 'Czeka na zakręcenie kołem';
      case 'voting':
        return this.needsMe()
          ? 'Oddaj głos'
          : `Oddane głosy: ${p.voteCount} z ${p.participantCount}`;
    }
  });
}
