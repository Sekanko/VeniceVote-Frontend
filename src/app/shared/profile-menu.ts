import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import type { User } from '../api/models';
import { Motion } from '../core/motion';
import { Sound } from '../core/sound';
import { Theme } from '../core/theme';
import { Avatar } from './avatar';

/** Awatar w nagłówku. Po kliknięciu pokazuje historię, szablony, Discorda i wylogowanie. */
@Component({
  selector: 'app-profile-menu',
  imports: [RouterLink, RouterLinkActive, Avatar],
  host: {
    class: 'relative block',
    '(document:click)': 'leave($event.target)',
    '(focusout)': 'leave($event.relatedTarget)',
    '(keydown.escape)': 'escape()',
  },
  template: `
    <button
      #toggle
      type="button"
      class="flex min-h-11 items-center gap-1.5 md:gap-3"
      [attr.aria-label]="'Profil: ' + user().name"
      [attr.aria-expanded]="open()"
      aria-controls="profile-menu"
      (click)="open.set(!open())"
    >
      <app-avatar [user]="user()" />
      <span class="hidden max-w-40 truncate md:inline">{{ user().name }}</span>
      <svg
        viewBox="0 0 12 8"
        class="w-3 transition-transform"
        [class.rotate-180]="open()"
        aria-hidden="true"
      >
        <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" stroke-width="2" />
      </svg>
    </button>
    <div
      id="profile-menu"
      [hidden]="!open()"
      class="sheet text-inchiostro absolute top-full right-0 z-20 mt-2 w-60"
    >
      <p class="font-display truncate text-center">{{ user().name }}</p>
      <div class="my-2 flex items-center gap-2" aria-hidden="true">
        <span class="bg-oro/60 h-px grow"></span>
        <span class="ballotta size-2.5!"></span>
        <span class="bg-oro/60 h-px grow"></span>
      </div>
      <nav aria-label="Profil">
        @for (link of links(); track link.to) {
          <a
            [routerLink]="link.to"
            routerLinkActive="text-porpora font-semibold"
            ariaCurrentWhenActive="page"
            class="hover:bg-porpora/10 block px-3 py-2.5"
            (click)="open.set(false)"
            >{{ link.label }}</a
          >
        }
      </nav>
      <button
        type="button"
        class="hover:bg-porpora/10 block w-full px-3 py-2.5 text-left sm:hidden"
        (click)="sound.toggle()"
      >
        {{ sound.muted() ? 'Włącz dźwięki' : 'Wycisz dźwięki' }}
      </button>
      <button
        type="button"
        class="hover:bg-porpora/10 block w-full px-3 py-2.5 text-left sm:hidden"
        (click)="theme.toggle()"
      >
        {{ theme.night() ? 'Tryb dzienny' : 'Tryb nocny' }}
      </button>
      <button
        type="button"
        class="hover:bg-porpora/10 block w-full px-3 py-2.5 text-left"
        (click)="motion.choose(motion.reduced() ? 'on' : 'off')"
      >
        {{ motion.reduced() ? 'Włącz animacje' : 'Wyłącz animacje' }}
      </button>
      <button
        type="button"
        class="text-porpora hover:bg-porpora/10 block w-full px-3 py-2.5 text-left"
        (click)="open.set(false); logout.emit()"
      >
        Wyloguj
      </button>
    </div>
  `,
})
export class ProfileMenu {
  protected readonly theme = inject(Theme);
  protected readonly motion = inject(Motion);
  protected readonly sound = inject(Sound);
  readonly user = input.required<User>();
  readonly logout = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');
  protected readonly open = signal(false);
  protected readonly links = computed(() => [
    { to: '/history', label: 'Historia' },
    { to: '/templates', label: 'Szablony' },
    { to: '/discord', label: 'Discord' },
    ...(this.user().admin ? [{ to: '/reports', label: 'Zgłoszenia treści' }] : []),
  ]);

  /** Zamyka menu, gdy kliknięcie albo fokus trafia poza nie. */
  protected leave(target: EventTarget | null): void {
    if (target instanceof Node && !this.host.contains(target)) this.open.set(false);
  }

  protected escape(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.toggle().nativeElement.focus();
  }
}
