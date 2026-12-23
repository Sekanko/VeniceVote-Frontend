import { Component, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, messageOf } from '../../api/api';
import { optionsOf, rulesOf } from '../templates/template';

/** Pierwszy krok nowej ankiety: pusty formularz albo zapisany szablon. */
@Component({
  selector: 'app-start-page',
  imports: [RouterLink],
  template: `
    <h1>Jak zaczynamy?</h1>
    <section
      class="sheet mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 sm:p-7!"
      aria-labelledby="blank"
    >
      <div class="min-w-0">
        <h2 id="blank" class="text-2xl!">Zacznij od zera</h2>
        <p class="mt-1">Wpisz pytanie i opcje, a potem wybierz, kto głosuje.</p>
      </div>
      <a routerLink="/polls/new" class="btn btn-primary w-full px-7! sm:w-auto">Pusta ankieta</a>
    </section>

    <section class="mt-10" aria-labelledby="from-template">
      <h2 id="from-template" class="text-2xl!">Użyj szablonu</h2>
      @if (templates.error(); as error) {
        <p role="alert" class="mt-3">
          {{ messageOf(error) }}
          <button type="button" class="btn btn-quiet" (click)="templates.reload()">Odśwież</button>
        </p>
      } @else if (templates.hasValue()) {
        @if (templates.value().length) {
          <p class="text-seppia">
            Przed startem możesz wszystko zmienić. Szablon zostanie bez zmian.
          </p>
        }
        <ul class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (t of templates.value(); track t.id) {
            <li class="sheet flex flex-col gap-2">
              <h3 class="text-lg wrap-anywhere">{{ t.name }}</h3>
              <p class="line-clamp-3 wrap-anywhere">{{ optionsOf(t) }}</p>
              <p class="text-seppia">{{ rulesOf(t) }}</p>
              <a
                class="btn mt-auto self-start"
                routerLink="/polls/new"
                [queryParams]="{ template: t.id }"
                [attr.aria-label]="'Użyj szablonu ' + t.name"
                >Użyj</a
              >
            </li>
          } @empty {
            <li class="sm:col-span-full">
              Nie masz jeszcze szablonów. Zapiszesz je w kreatorze ankiety albo z zakończonego
              głosowania.
            </li>
          }
        </ul>
      } @else {
        <p role="status" class="mt-3">Wczytuję…</p>
      }
    </section>
  `,
})
export class StartPage {
  private readonly api = inject(Api);
  protected readonly templates = resource({ loader: () => this.api.templates() });
  protected readonly messageOf = messageOf;
  protected readonly optionsOf = optionsOf;
  protected readonly rulesOf = rulesOf;
}
