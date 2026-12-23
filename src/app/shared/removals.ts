import { Component, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, messageOf } from '../api/api';
import { CONTACT } from '../core/contact';
import { formatDate } from './poll';

/** Uzasadnienia dla autora usuniętych treści (art. 17 aktu o usługach cyfrowych). */
@Component({
  selector: 'app-removals',
  imports: [RouterLink],
  host: { class: 'block' },
  template: `
    @if (removals.hasValue()) {
      @for (removal of removals.value(); track removal.number) {
        <section
          class="sheet border-porpora! mt-6 space-y-2"
          [attr.aria-labelledby]="'removal-' + removal.number"
        >
          <h2 [id]="'removal-' + removal.number">
            {{ removal.message ? 'Usunęliśmy Twoją wiadomość' : 'Usunęliśmy Twoją ankietę' }}
          </h2>
          <blockquote class="border-oro border-l-4 pl-3 wrap-anywhere whitespace-pre-line">
            {{ removal.content }}
          </blockquote>
          <p>
            <strong>Dlaczego:</strong>
            <span class="wrap-anywhere whitespace-pre-line"> {{ removal.statement }}</span>
          </p>
          <p>
            Decyzję podjął człowiek {{ date(removal.decidedAt) }}, po zgłoszeniu nr
            {{ removal.number }}. Treść usunęliśmy na stałe i dla wszystkich.
          </p>
          <p>
            Nie zgadzasz się? W ciągu 6 miesięcy napisz na
            <a class="underline" [href]="'mailto:' + contact">{{ contact }}</a> i podaj ten numer.
            Możesz też złożyć skargę do Prezesa UKE lub pójść do sądu.
            <a class="underline" routerLink="/terms" fragment="odwolanie">Zasady odwołania</a>
          </p>
          @if (error()) {
            <p role="alert" class="text-allarme font-semibold">{{ error() }}</p>
          }
          <button type="button" class="btn" (click)="dismiss(removal.number)">Zamknij</button>
        </section>
      }
    }
  `,
})
export class Removals {
  private readonly api = inject(Api);
  protected readonly contact = CONTACT;
  protected readonly date = formatDate;
  protected readonly error = signal('');
  protected readonly removals = resource({ loader: () => this.api.removals() });

  protected async dismiss(number: number): Promise<void> {
    this.error.set('');
    try {
      await this.api.dismissRemoval(number);
      this.removals.reload();
    } catch (error) {
      this.error.set(messageOf(error));
    }
  }
}
