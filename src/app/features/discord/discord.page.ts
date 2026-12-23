import { Component, computed, inject, Injector, input, resource, signal } from '@angular/core';
import { Api, messageOf } from '../../api/api';
import type { DiscordServer } from '../../api/models';
import { FocusOnShow, focusLater } from '../../core/focus';
import { LoadFailure } from '../../shared/load-failure';

const ERRORS: Record<string, string> = {
  access_denied: 'Dodawanie bota zostało anulowane.',
  expired: 'Ten link do dodania bota wygasł. Spróbuj jeszcze raz.',
};

@Component({
  selector: 'app-discord-page',
  imports: [FocusOnShow, LoadFailure],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 id="discord" tabindex="-1">Discord</h1>
      @if (discord.hasValue() && discord.value().enabled) {
        <!-- Zwykłe przejście, nie router: serwer odsyła stąd do Discorda. -->
        <a href="/api/discord/connect" class="btn btn-primary">Dodaj bota do serwera</a>
      }
    </div>
    @if (failure()) {
      <p role="alert" class="text-allarme mt-4 font-semibold">{{ failure() }}</p>
    }
    @if (discord.error(); as problem) {
      <app-load-failure class="mt-6" [error]="problem" (retry)="discord.reload()" />
    } @else if (discord.value(); as d) {
      @if (!d.enabled) {
        <p class="sheet mt-6">
          Bot nie jest jeszcze skonfigurowany, więc wyników nie da się tu wysyłać na Discorda.
        </p>
      } @else {
        <p class="text-seppia mt-2 max-w-2xl">
          Bot ogłasza wyniki Twoich głosowań na wybranym kanale. Dodać go może osoba, która ma na
          serwerze uprawnienie „Zarządzanie serwerem”. Czy i co wysłać, ustawiasz osobno w każdej
          ankiecie.
        </p>
        <ul class="mt-6 grid items-start gap-4 md:grid-cols-2">
          @for (server of d.servers; track server.id) {
            <li class="sheet">
              <h2 class="wrap-anywhere">{{ server.name }}</h2>
              @if (server.id === added() && !server.channelId && !server.problem) {
                <p class="text-laguna mt-1 font-semibold" role="status">
                  Bot już tu jest. Wybierz jeszcze kanał.
                </p>
              }
              @if (server.problem) {
                <p class="text-allarme mt-2">{{ server.problem }}</p>
              } @else {
                <label class="mt-3 block font-semibold" [for]="'channel-' + server.id"
                  >Domyślny kanał</label
                >
                <select
                  class="field mt-1"
                  [id]="'channel-' + server.id"
                  [disabled]="busy() === server.id"
                  (change)="setChannel(server, $any($event.target).value)"
                >
                  <option value="" disabled [selected]="!server.channelId">Wybierz kanał</option>
                  @for (channel of server.channels; track channel.id) {
                    <option [value]="channel.id" [selected]="channel.id === server.channelId">
                      #{{ channel.name }}
                    </option>
                  }
                </select>
                <p class="text-seppia mt-1">
                  Brakuje kanału? Bot widzi tylko te, do których ma dostęp na Discordzie.
                </p>
              }
              @if (note()?.id === server.id) {
                <p
                  class="mt-2 font-semibold"
                  [class]="note()!.failed ? 'text-allarme' : 'text-laguna'"
                  [attr.role]="note()!.failed ? 'alert' : 'status'"
                >
                  {{ note()!.text }}
                </p>
              }
              <div class="mt-3 flex flex-wrap gap-2">
                @if (removing() === server.id) {
                  <p class="w-full" appFocusOnShow>
                    Zaplanowane wyniki tu nie trafią. Sam bot zostanie na serwerze, dopóki nie
                    usuniesz go w Discordzie.
                  </p>
                  <button type="button" class="btn" (click)="remove(server)">Odłącz serwer</button>
                  <button type="button" class="btn btn-quiet" (click)="keep()">Zostaw</button>
                } @else {
                  @if (server.channelId) {
                    <button
                      type="button"
                      class="btn"
                      [disabled]="busy() === server.id"
                      [attr.aria-label]="'Wyślij próbną wiadomość: ' + server.name"
                      (click)="test(server)"
                    >
                      Wyślij próbną wiadomość
                    </button>
                  }
                  <button
                    type="button"
                    class="btn btn-quiet"
                    [attr.aria-label]="'Odłącz serwer ' + server.name"
                    (click)="removing.set(server.id)"
                  >
                    Odłącz
                  </button>
                }
              </div>
            </li>
          } @empty {
            <li class="sheet">Nie masz jeszcze żadnego serwera z botem.</li>
          }
        </ul>
      }
    } @else if (discord.isLoading()) {
      <p role="status" class="mt-6">Wczytuję…</p>
    }
  `,
})
export class DiscordPage {
  private readonly api = inject(Api);
  private readonly injector = inject(Injector);
  /** Parametry adresu, z którymi wraca się z Discorda. */
  readonly added = input<string>();
  readonly error = input<string>();

  protected readonly discord = resource({ loader: () => this.api.discord() });
  protected readonly busy = signal('');
  protected readonly removing = signal('');
  protected readonly note = signal<{ id: string; text: string; failed: boolean } | null>(null);
  private readonly removeError = signal('');
  protected readonly failure = computed(() => {
    const code = this.error();
    return (
      this.removeError() ||
      (code && (ERRORS[code] ?? 'Nie udało się dodać bota. Spróbuj jeszcze raz.'))
    );
  });

  protected setChannel(server: DiscordServer, channelId: string): Promise<void> {
    return this.act(server, 'Zapisano.', async () => {
      await this.api.setDiscordChannel(server.id, channelId);
      this.discord.update(
        (d) =>
          d && {
            ...d,
            servers: d.servers.map((s) => (s.id === server.id ? { ...s, channelId } : s)),
          },
      );
    });
  }

  protected test(server: DiscordServer): Promise<void> {
    return this.act(server, 'Wysłano. Sprawdź kanał na Discordzie.', () =>
      this.api.testDiscord(server.id),
    );
  }

  private async act(server: DiscordServer, done: string, call: () => Promise<void>) {
    this.busy.set(server.id);
    this.note.set(null);
    try {
      await call();
      this.note.set({ id: server.id, text: done, failed: false });
    } catch (error) {
      this.note.set({ id: server.id, text: messageOf(error), failed: true });
    } finally {
      this.busy.set('');
    }
  }

  protected keep(): void {
    this.removing.set('');
    focusLater('discord', this.injector);
  }

  protected async remove(server: DiscordServer): Promise<void> {
    this.removeError.set('');
    try {
      await this.api.disconnectDiscord(server.id);
      this.discord.reload();
    } catch (error) {
      this.removeError.set(messageOf(error));
    }
    this.keep();
  }
}
