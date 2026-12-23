import { Component, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import type { User } from '../api/models';
import { Avatar } from './avatar';

/** Awatar w nagłówku. Po kliknięciu pokazuje historię, szablony i wylogowanie. */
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
      class="bg-porpora-dark border-oro absolute top-full right-0 z-20 mt-1 w-56 border py-2 shadow-lg"
    >
      <p class="border-carta/25 mb-2 truncate border-b px-4 pb-2 md:hidden">{{ user().name }}</p>
      <nav aria-label="Profil">
        @for (link of links; track link.to) {
          <a
            [routerLink]="link.to"
            routerLinkActive="border-oro!"
            ariaCurrentWhenActive="page"
            class="hover:bg-porpora block border-l-4 border-transparent px-4 py-2.5"
            (click)="open.set(false)"
            >{{ link.label }}</a
          >
        }
      </nav>
      <button
        type="button"
        class="hover:bg-porpora block w-full border-l-4 border-transparent px-4 py-2.5 text-left"
        (click)="open.set(false); logout.emit()"
      >
        Wyloguj
      </button>
    </div>
  `,
})
export class ProfileMenu {
  readonly user = input.required<User>();
  readonly logout = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');
  protected readonly open = signal(false);
  protected readonly links = [
    { to: '/history', label: 'Historia' },
    { to: '/templates', label: 'Szablony' },
  ];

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
