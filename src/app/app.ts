import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationStart,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { Motion } from './core/motion';
import { NavigationFailure } from './core/navigation-failure';
import { Session } from './core/session';
import { ProfileMenu } from './shared/profile-menu';
import { SoundToggle } from './shared/sound-toggle';
import { ThemeToggle } from './shared/theme-toggle';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ProfileMenu, SoundToggle, ThemeToggle],
  host: { class: 'flex min-h-dvh flex-col overflow-x-clip' },
  template: `
    <a
      href="#main"
      (click)="skip($event)"
      class="btn btn-primary absolute -top-20 left-2 z-10 focus:top-2"
      >Przejdź do treści</a
    >
    <header class="dark-surface bg-portico text-avorio">
      <div
        class="mx-auto flex max-w-(--page,72rem) flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-6 px-4 pt-3 pb-1"
      >
        <a routerLink="/" class="font-display flex items-center gap-2 text-xl">
          <img src="logo.svg" alt="" width="40" height="40" />VeniceVote
        </a>
        @if (session.user(); as user) {
          <nav aria-label="Główna">
            <a
              routerLink="/"
              routerLinkActive="border-oro!"
              [routerLinkActiveOptions]="{ exact: true }"
              ariaCurrentWhenActive="page"
              class="border-b-2 border-transparent py-2 hover:border-avorio/50"
              >Pulpit</a
            >
          </nav>
        }
        <!-- Na telefonie zalogowana osoba ma te przełączniki w menu profilu, bo nagłówek ma jeden wiersz. -->
        <div class="ml-auto flex" [class.max-sm:hidden]="session.user()">
          @if (session.user()) {
            <app-sound-toggle />
          }
          <app-theme-toggle />
        </div>
        @if (session.user(); as user) {
          <app-profile-menu class="max-sm:ml-auto" [user]="user" (logout)="logout()" />
        }
      </div>
    </header>
    <div class="arcade pointer-events-none z-1 h-14" aria-hidden="true"></div>
    @if (error()) {
      <p role="alert" class="bg-lacca text-avorio px-4 py-2 text-center">{{ error() }}</p>
    }
    @if (failure.url(); as url) {
      <div role="alert" class="dark-surface bg-lacca text-avorio px-4 py-2 text-center">
        Nie udało się otworzyć strony. Sprawdź połączenie.
        <a class="ml-2 underline" [href]="url">Spróbuj ponownie</a>
      </div>
    }
    <main
      id="main"
      tabindex="-1"
      class="mx-auto w-full max-w-(--page,72rem) grow px-4 py-6 outline-none"
    >
      <router-outlet />
    </main>
    <footer
      class="text-seppia flex flex-wrap justify-center gap-x-6 gap-y-2 px-4 py-6 underline underline-offset-4"
    >
      <a routerLink="/terms">Regulamin</a>
      <a routerLink="/privacy">Prywatność</a>
      <a routerLink="/report">Zgłoś treść</a>
    </footer>
  `,
})
export class App {
  protected readonly session = inject(Session);
  protected readonly failure = inject(NavigationFailure);
  protected readonly error = signal('');

  constructor() {
    inject(Motion); // od startu, bo ustawia też animacje w styles.css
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
