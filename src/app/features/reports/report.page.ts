import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, messageOf } from '../../api/api';
import type { ReportCategory } from '../../api/models';
import { CONTACT } from '../../core/contact';
import { FocusOnShow } from '../../core/focus';
import { CATEGORIES } from '../../shared/report';

/** Zgłoszenie nielegalnej treści. Działa także bez logowania. */
@Component({
  selector: 'app-report-page',
  imports: [RouterLink, FocusOnShow],
  template: `
    <section class="sheet mx-auto max-w-2xl sm:px-7! sm:py-7!">
      @if (number(); as id) {
        <h1 appFocusOnShow>Zgłoszenie nr {{ id }} przyjęte</h1>
        <p class="mt-3">
          Rozpatrzy je człowiek.
          @if (email().trim()) {
            Potwierdzenie i decyzję wyślemy na {{ email().trim() }}.
          } @else {
            Nie podano adresu e-mail, więc nie wyślemy decyzji. Zapisz numer, jeśli chcesz o nią
            zapytać.
          }
        </p>
        <p class="mt-3">
          Coś dopisać? Napisz na
          <a class="underline" [href]="'mailto:' + contact">{{ contact }}</a>, podając numer.
        </p>
      } @else {
        <h1>Zgłoś treść</h1>
        <p class="mt-2">
          Usuwamy treści, które łamią prawo albo
          <a class="underline" routerLink="/terms" fragment="wolno" target="_blank">regulamin</a>.
          Gdy ktoś jest w niebezpieczeństwie, najpierw zadzwoń pod
          <a class="underline" href="tel:112">112</a>.
        </p>
        <form class="mt-5 space-y-5" (submit)="send($event)" novalidate>
          @if (poll()) {
            <p class="border-oro bg-campo border-l-4 px-4 py-2">
              {{ message() ? 'Zgłaszasz wiadomość na czacie.' : 'Zgłaszasz całą ankietę.' }}
              Jej treść dołączymy sami.
            </p>
          } @else {
            <div>
              <label for="location" class="font-semibold">Gdzie jest ta treść?</label>
              <input
                id="location"
                class="field mt-1"
                maxlength="500"
                placeholder="Link do ankiety, nazwa osoby, godzina wiadomości"
                [value]="location()"
                (input)="location.set($any($event.target).value)"
              />
            </div>
          }
          <div>
            <label for="category" class="font-semibold">Czego dotyczy zgłoszenie?</label>
            <select
              id="category"
              class="field mt-1"
              (change)="category.set($any($event.target).value)"
            >
              <option value="" disabled [selected]="!category()">Wybierz</option>
              @for (c of categories; track c.value) {
                <option [value]="c.value" [selected]="category() === c.value">{{ c.label }}</option>
              }
            </select>
          </div>
          <div>
            <label for="reason" class="font-semibold">Dlaczego ta treść jest niedozwolona?</label>
            <textarea
              id="reason"
              class="field mt-1"
              rows="4"
              maxlength="2000"
              [value]="reason()"
              (input)="reason.set($any($event.target).value)"
            ></textarea>
          </div>
          <div class="grid gap-5 sm:grid-cols-2">
            <div>
              <label for="name" class="font-semibold">Imię i nazwisko lub nazwa</label>
              <input
                id="name"
                class="field mt-1"
                maxlength="100"
                autocomplete="name"
                aria-describedby="optional"
                [value]="name()"
                (input)="name.set($any($event.target).value)"
              />
            </div>
            <div>
              <label for="email" class="font-semibold">E-mail</label>
              <input
                id="email"
                type="email"
                class="field mt-1"
                maxlength="254"
                autocomplete="email"
                aria-describedby="optional"
                [value]="email()"
                (input)="email.set($any($event.target).value)"
              />
            </div>
          </div>
          <p id="optional" class="text-seppia mt-2!">
            Te dwa pola są dobrowolne, ale bez adresu nie wyślemy potwierdzenia ani decyzji. Autor
            treści nie dowie się, kto ją zgłosił.
            <a class="underline" routerLink="/privacy" target="_blank">Co robimy z danymi</a>
          </p>
          <label class="flex gap-3">
            <input
              type="checkbox"
              class="mt-1 size-5 shrink-0"
              [checked]="goodFaith()"
              (change)="goodFaith.set($any($event.target).checked)"
            />
            <span>Oświadczam, że zgłaszam w dobrej wierze, a podane informacje są prawdziwe.</span>
          </label>
          @if (error()) {
            <p role="alert" class="text-allarme font-semibold">{{ error() }}</p>
          }
          <button class="btn btn-primary w-full sm:w-auto" [disabled]="busy()">
            Wyślij zgłoszenie
          </button>
        </form>
      }
    </section>
  `,
})
export class ReportPage {
  private readonly api = inject(Api);
  readonly poll = input<string>();
  readonly message = input<string>();

  protected readonly contact = CONTACT;
  protected readonly categories = CATEGORIES;
  protected readonly category = signal<ReportCategory | ''>('');
  protected readonly location = signal('');
  protected readonly reason = signal('');
  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly goodFaith = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly number = signal(0);

  private readonly missing = computed(() => {
    if (!this.poll() && !this.location().trim()) return 'Napisz, gdzie jest ta treść.';
    if (!this.category()) return 'Wybierz, czego dotyczy zgłoszenie.';
    if (this.reason().trim().length < 10) return 'Napisz, dlaczego ta treść jest niedozwolona.';
    if (!this.goodFaith()) return 'Zaznacz oświadczenie na końcu formularza.';
    return '';
  });

  protected async send(event: Event): Promise<void> {
    event.preventDefault();
    const category = this.category();
    this.error.set(this.missing());
    if (this.error() || !category || this.busy()) return;
    this.busy.set(true);
    try {
      const { number } = await this.api.report({
        category,
        reason: this.reason(),
        location: this.location(),
        pollId: this.poll(),
        messageId: this.message(),
        name: this.name(),
        email: this.email(),
        goodFaith: this.goodFaith(),
      });
      this.number.set(number);
    } catch (error) {
      this.error.set(messageOf(error));
    } finally {
      this.busy.set(false);
    }
  }
}
