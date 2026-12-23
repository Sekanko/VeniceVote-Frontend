import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Poll } from '../../api/models';
import { FocusOnShow } from '../../core/focus';
import { Session } from '../../core/session';
import { allowedCounts, basicOptions, participantOf, plural } from '../../shared/poll';

@Component({
  selector: 'app-ballot',
  imports: [RouterLink, FocusOnShow],
  template: `
    <form class="sheet mx-auto max-w-2xl px-6! py-8!" (submit)="submit($event)">
      <p class="text-seppia">{{ poll().owner.name }} pyta</p>
      <h1 class="wrap-anywhere" appFocusOnShow>{{ poll().title }}</h1>

      @if (counts().length > 1) {
        <fieldset class="mt-6">
          <legend class="font-semibold">Ile głosów oddajesz?</legend>
          <div class="mt-2 flex flex-wrap gap-2">
            @for (n of counts(); track n) {
              <label class="chip">
                <input
                  type="radio"
                  name="count"
                  class="sr-only"
                  [checked]="count() === n"
                  (change)="count.set(n)"
                />
                {{ n === options().length ? 'Wszystkie (' + n + ')' : n }}
              </label>
            }
          </div>
        </fieldset>
      }

      <fieldset class="mt-6">
        <legend class="font-semibold">Wybierz {{ votes(count()) }}</legend>
        <ul class="mt-2 space-y-2">
          @for (option of options(); track option.id) {
            <li>
              <label
                class="has-checked:border-porpora has-checked:bg-pergamena flex min-h-12 items-center gap-3 border border-inchiostro/25 bg-campo px-3 py-2 has-focus-visible:outline-3"
              >
                <input
                  class="sr-only"
                  name="option"
                  [type]="count() === 1 ? 'radio' : 'checkbox'"
                  [checked]="picked().includes(option.id)"
                  [disabled]="
                    everything() || (count() > 1 && full() && !picked().includes(option.id))
                  "
                  (change)="toggle(option.id)"
                />
                <!-- Urna: kulka wpada po zaznaczeniu -->
                <span
                  class="border-laguna flex size-8 shrink-0 items-end justify-center rounded-b-full border-2 border-t-0"
                  aria-hidden="true"
                >
                  @if (picked().includes(option.id)) {
                    <span class="ballotta drop mb-0.5"></span>
                  }
                </span>
                <span class="wrap-anywhere">{{ option.label }}</span>
              </label>
            </li>
          }
        </ul>
      </fieldset>

      @if (special().length) {
        <p class="text-seppia mt-4 wrap-anywhere">
          Poza głosowaniem na kole będą: {{ specialText() }}.
        </p>
      }

      @if (poll().resultOnDiscord) {
        <p class="text-seppia mt-4">
          Wynik może trafić na Discorda. Kto na co głosował, zostaje w VeniceVote.
        </p>
      }

      <div class="mt-5 flex min-h-6 flex-wrap items-center gap-1" aria-hidden="true">
        @for (ball of left(); track ball) {
          <span class="ballotta"></span>
        }
      </div>
      <p role="status" class="font-semibold">{{ statusText() }}</p>
      @if (count() > 1) {
        <p class="text-seppia">Każda z wybranych opcji dostanie 1/{{ count() }} Twojego udziału.</p>
      }
      @if (error()) {
        <p role="alert" class="text-allarme mt-3 font-semibold">{{ error() }}</p>
      }
      <button class="btn btn-primary mt-5 w-full" [disabled]="busy() || !full()">Oddaj głos</button>
      <p class="text-seppia mt-2 text-center">Głosu nie można potem zmienić.</p>
      @if (editable()) {
        <a class="btn btn-quiet mt-2 w-full" [routerLink]="['/polls', poll().id, 'edit']"
          >Edytuj ankietę</a
        >
      }
    </form>
  `,
  styles: `
    .drop {
      animation: drop 0.35s cubic-bezier(0.3, 0, 0.6, 1.3);
    }
    @keyframes drop {
      from {
        transform: translateY(-1.75rem);
        opacity: 0;
      }
    }
  `,
})
export class Ballot {
  private readonly me = inject(Session).user;
  readonly poll = input.required<Poll>();
  readonly busy = input(false);
  readonly error = input('');
  readonly voted = output<string[]>();

  protected readonly options = computed(() => basicOptions(this.poll()));
  protected readonly special = computed(() => this.poll().options.filter((o) => o.percent));
  protected readonly specialText = computed(() =>
    this.special()
      .map((o) => `${o.label} (${o.percent}%)`)
      .join(', '),
  );
  protected readonly counts = computed(() => {
    const mine = participantOf(this.poll(), this.me()!.id)?.voteRule ?? this.poll().voteRule;
    return allowedCounts(mine, this.options().length);
  });
  protected readonly count = linkedSignal(() => this.counts()[0]);
  protected readonly everything = computed(() => this.count() === this.options().length);
  /** Zmiana liczby głosów zostawia wybór, o ile się w niej mieści. */
  protected readonly picked = linkedSignal<{ count: number; ids: string[] }, string[]>({
    source: () => ({ count: this.count(), ids: this.options().map((o) => o.id) }),
    computation: ({ count, ids }, previous) => {
      if (count === ids.length) return ids;
      const kept = (previous?.value ?? []).filter((id) => ids.includes(id));
      return kept.length <= count ? kept : [];
    },
  });
  protected readonly full = computed(() => this.picked().length === this.count());
  protected readonly left = computed(() =>
    Array.from({ length: this.count() - this.picked().length }, (_, i) => i),
  );
  protected readonly statusText = computed(() => {
    const left = this.left().length;
    return left ? `Zostało: ${this.votes(left)}` : 'Wszystkie kulki są w urnach.';
  });
  protected readonly editable = computed(
    () =>
      this.poll().owner.id === this.me()?.id && !this.poll().participants.some((p) => p.hasVoted),
  );

  protected votes = (n: number) => plural(n, 'głos', 'głosy', 'głosów');

  protected toggle(id: string): void {
    this.picked.update((ids) => {
      if (this.count() === 1) return [id];
      return ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];
    });
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.full()) this.voted.emit(this.picked());
  }
}
