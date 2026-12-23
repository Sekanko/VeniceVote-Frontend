import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationStart,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { NavigationFailure } from './core/navigation-failure';
import { Session } from './core/session';
import { Avatar } from './shared/avatar';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Avatar],
  host: { class: 'flex min-h-dvh flex-col' },
  template: `
    <a
      href="#main"
      (click)="skip($event)"
      class="btn btn-primary absolute -top-20 left-2 z-10 focus:top-2"
      >Przejdź do treści</a
    >
    <header class="dark-surface bg-porpora-dark text-carta">
      <div
        class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-6 px-4 pt-3 pb-1"
      >
        <a routerLink="/" class="font-display flex items-center gap-2 text-xl">
          <img src="logo.svg" alt="" width="40" height="40" />VeniceVote
        </a>
        @if (session.user(); as user) {
          <nav aria-label="Główna" class="order-last flex w-full gap-5 sm:order-none sm:w-auto">
            @for (link of links; track link.to) {
              <a
                [routerLink]="link.to"
                routerLinkActive="border-oro!"
                [routerLinkActiveOptions]="{ exact: link.to === '/' }"
                ariaCurrentWhenActive="page"
                class="border-b-2 border-transparent py-2 hover:border-carta/50"
                >{{ link.label }}</a
              >
            }
          </nav>
          <div class="ml-auto flex items-center gap-3">
            <app-avatar [user]="user" />
            <span class="hidden max-w-40 truncate md:inline">{{ user.name }}</span>
            <button type="button" class="py-2 underline underline-offset-4" (click)="logout()">
              Wyloguj
            </button>
          </div>
        }
      </div>
    </header>
    <div class="h-14 bg-[url('/arcade.svg')] bg-repeat-x" aria-hidden="true"></div>
    @if (error()) {
      <p role="alert" class="bg-porpora text-carta px-4 py-2 text-center">{{ error() }}</p>
    }
    @if (failure.url(); as url) {
      <div role="alert" class="dark-surface bg-porpora text-carta px-4 py-2 text-center">
        Nie udało się otworzyć strony. Sprawdź połączenie.
        <a class="ml-2 underline" [href]="url">Spróbuj ponownie</a>
      </div>
    }
    <main id="main" tabindex="-1" class="mx-auto w-full max-w-6xl grow px-4 py-6 outline-none">
      <router-outlet />
    </main>
    <footer class="text-seppia px-4 py-6 text-center">
      <a routerLink="/privacy" class="underline underline-offset-4">Prywatność</a>
    </footer>
  `,
})
export class App {
  protected readonly session = inject(Session);
  protected readonly failure = inject(NavigationFailure);
  protected readonly error = signal('');
  protected readonly links = [
    { to: '/', label: 'Pulpit' },
    { to: '/templates', label: 'Szablony' },
    { to: '/history', label: 'Historia' },
  ];

  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationStart) this.failure.url.set('');
      });
  }

  protected skip(event: Event): void {
    event.preventDefault(); // <base href> zamieniłby #main na stronę główną
    document.getElementById('main')?.focus();
  }

  protected async logout(): Promise<void> {
    try {
      await this.session.logout();
    } catch {
      this.error.set('Nie udało się wylogować. Spróbuj ponownie.');
    }
  }
}
