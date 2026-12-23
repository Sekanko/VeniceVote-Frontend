import { Component, computed, effect, inject, input, model, resource } from '@angular/core';
import { Api, messageOf } from '../../api/api';
import type { DiscordTarget } from '../../api/models';
import { canSendTo, defaultTarget, MessageValues } from '../../shared/discord';
import { DiscordMessage } from '../../shared/discord-message';

/** Sekcja kreatora: czy, kiedy i dokąd wysłać wynik. Bez skonfigurowanego bota jej nie ma. */
@Component({
  selector: 'app-discord-section',
  imports: [DiscordMessage],
  host: { '(window:focus)': 'refresh()' },
  template: `
    @if (discord.error(); as error) {
      <section class="sheet" aria-labelledby="discord-title">
        <h2 id="discord-title">Wynik na Discordzie</h2>
        <p role="alert" class="text-allarme mt-2">{{ messageOf(error) }}</p>
        <button type="button" class="btn mt-3" (click)="discord.reload()">Spróbuj ponownie</button>
      </section>
    } @else if (discord.value(); as d) {
      @if (d.enabled) {
        <section class="sheet" aria-labelledby="discord-title">
          <h2 id="discord-title">Wynik na Discordzie</h2>
          @if (!d.servers.length) {
            <p class="text-seppia mt-2">
              Bot może ogłosić wynik na kanale Twojego serwera. Najpierw go tam dodaj, a potem wróć
              do tej karty.
            </p>
            <a class="btn mt-3" href="/discord" target="_blank">Dodaj bota (nowa karta)</a>
          } @else {
            <div
              class="mt-3 flex flex-wrap gap-2"
              role="radiogroup"
              aria-labelledby="discord-title"
            >
              <label class="chip">
                <input
                  type="radio"
                  name="discord"
                  class="sr-only"
                  [checked]="!target()"
                  (change)="target.set(undefined)"
                />Nie wysyłaj
              </label>
              <label class="chip">
                <input
                  type="radio"
                  name="discord"
                  class="sr-only"
                  [checked]="target()?.auto === true"
                  (change)="send(true)"
                />Wyślij automatycznie
              </label>
              <label class="chip">
                <input
                  type="radio"
                  name="discord"
                  class="sr-only"
                  [checked]="target()?.auto === false"
                  (change)="send(false)"
                />Wyślę ręcznie
              </label>
            </div>
            <p class="text-seppia mt-2">
              @if (!target()) {
                Wynik zostanie w VeniceVote. Po losowaniu i tak możesz go wysłać z pokoju.
              } @else if (target()!.auto) {
                Bot wyśle wiadomość sam, gdy koło stanie.
              } @else {
                Po losowaniu zobaczysz w pokoju przycisk. Przed wysłaniem możesz jeszcze zmienić
                treść.
              }
            </p>
            @if (target(); as t) {
              <app-discord-message
                class="mt-4"
                [discord]="d"
                [target]="t"
                (targetChange)="target.set($event)"
                [values]="values()"
                previewLabel="Podgląd z przykładowym wynikiem"
              />
            }
          }
        </section>
      }
    }
  `,
})
export class DiscordSection {
  private readonly api = inject(Api);
  readonly target = model<DiscordTarget>();
  readonly values = input.required<MessageValues>();
  protected readonly discord = resource({ loader: () => this.api.discord() });
  protected readonly messageOf = messageOf;

  /** Czy wybrany kanał nadal istnieje. Gdy nie wiemy, rozstrzygnie serwer. */
  readonly valid = computed(() => {
    const target = this.target();
    if (!target || !this.discord.hasValue()) return true;
    return canSendTo(this.discord.value(), target);
  });

  constructor() {
    // Szablon albo kopia mogą wskazywać Discorda, którego już nie ma. Nie blokuj wtedy zapisu.
    effect(() => {
      if (!this.discord.hasValue() || !this.target()) return;
      const { enabled, servers } = this.discord.value();
      if (!enabled || !servers.length) this.target.set(undefined);
    });
  }

  protected send(auto: boolean): void {
    this.target.set({ ...(this.target() ?? defaultTarget(this.discord.value()!)), auto });
  }

  /** Po powrocie z karty, w której dodawano bota. */
  protected refresh(): void {
    if (this.discord.hasValue() && this.discord.value().enabled) this.discord.reload();
  }
}
