import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Api, messageOf } from '../api/api';
import type { User } from '../api/models';
import { Avatar } from './avatar';

@Component({
  selector: 'app-user-picker',
  imports: [Avatar],
  template: `
    <label class="block font-semibold" for="person">Dodaj osobę</label>
    <input
      #field
      id="person"
      type="search"
      class="field mt-1"
      placeholder="Wpisz nazwę"
      autocomplete="off"
      aria-describedby="person-hint"
      [value]="term()"
      (input)="search($any($event.target).value)"
      (keydown.enter)="$event.preventDefault()"
    />
    <p id="person-hint" class="text-seppia mt-1" role="status">{{ hint() }}</p>
    @if (visible().length) {
      <ul class="mt-2 divide-y divide-inchiostro/10 border border-inchiostro/20 bg-campo">
        @for (user of visible(); track user.id) {
          <li>
            <button
              type="button"
              class="hover:bg-pergamena flex w-full items-center gap-3 px-3 py-2 text-left"
              (click)="pick(user, field)"
            >
              <app-avatar [user]="user" />
              <span class="wrap-anywhere">{{ user.name }}</span>
              <span class="text-porpora ml-auto font-semibold">Dodaj</span>
            </button>
          </li>
        }
      </ul>
    }
  `,
})
export class UserPicker {
  private readonly api = inject(Api);
  readonly excluded = input<string[]>([]);
  readonly picked = output<User>();

  protected readonly term = signal('');
  private readonly found = signal<User[] | null>(null);
  private readonly error = signal('');
  private timer?: ReturnType<typeof setTimeout>;

  protected readonly visible = computed(() =>
    (this.found() ?? []).filter((u) => !this.excluded().includes(u.id)),
  );
  protected readonly hint = computed(() => {
    if (this.error()) return this.error();
    const count = this.visible().length;
    if (count) return `Znaleziono: ${count}.`;
    if (this.found()?.length) return 'Ta osoba jest już na liście.';
    if (this.found())
      return 'Nie ma takiej osoby. Znajdziesz tylko tych, którzy choć raz zalogowali się do VeniceVote.';
    return 'Szukamy wśród osób, które choć raz zalogowały się do VeniceVote.';
  });

  protected pick(user: User, field: HTMLInputElement): void {
    this.picked.emit(user);
    field.value = '';
    this.search('');
    field.focus();
  }

  protected search(raw: string): void {
    this.term.set(raw);
    clearTimeout(this.timer);
    const term = raw.trim();
    if (term.length < 2) {
      this.found.set(null);
      this.error.set('');
      return;
    }
    this.timer = setTimeout(async () => {
      try {
        const users = await this.api.searchUsers(term);
        if (term !== this.term().trim()) return; // odpowiedź na starsze zapytanie
        this.found.set(users);
        this.error.set('');
      } catch (error) {
        this.error.set(messageOf(error));
      }
    }, 250);
  }
}
