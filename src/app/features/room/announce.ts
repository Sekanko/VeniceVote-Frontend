import {
  Component,
  computed,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  resource,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, messageOf } from '../../api/api';
import type { DiscordTarget, Poll } from '../../api/models';
import { focusLater } from '../../core/focus';
import { canSendTo, defaultTarget, describeWheel, MessageValues } from '../../shared/discord';
import { DiscordMessage } from '../../shared/discord-message';
import { LoadFailure } from '../../shared/load-failure';
import { formatDate, formatShare } from '../../shared/poll';

/** Po losowaniu: co stało się z wiadomością na Discorda i wysłanie jej ręcznie. Tylko dla właściciela. */
@Component({
  selector: 'app-announce',
  imports: [RouterLink, DiscordMessage, LoadFailure],
  host: { class: 'block' },
  template: `
    @if (discord.error(); as problem) {
      <div class="border-inchiostro/15 border-t pt-3">
        <h3 class="text-lg">Discord</h3>
        <app-load-failure class="mt-1" [error]="problem" (retry)="discord.reload()" />
      </div>
    } @else if (discord.value(); as d) {
      @if (d.enabled) {
        <div class="border-inchiostro/15 border-t pt-3">
          <h3 id="announce" class="text-lg" tabindex="-1">Discord</h3>
          @if (poll().discord; as sent) {
            <p class="mt-1 wrap-anywhere" role="status">
              @if (sent.sentAt) {
                Wysłano na #{{ sent.channelName }} ({{ sent.guildName }}),
                {{ formatDate(sent.sentAt) }}.
              } @else if (sent.auto && !sent.problem) {
                Bot zaraz wyśle wynik na #{{ sent.channelName }} ({{ sent.guildName }}).
              } @else if (!sent.auto && !sent.problem) {
                Wynik czeka, aż go wyślesz.
              }
            </p>
            @if (sent.problem && !error()) {
              <p role="alert" class="text-allarme mt-1">Nie wysłano. {{ sent.problem }}</p>
            }
          }
          @if (error()) {
            <p role="alert" class="text-allarme mt-1">Nie wysłano. {{ error() }}</p>
          }
          @if (!d.servers.length) {
            <a class="btn btn-quiet mt-2 w-full" routerLink="/discord">Dodaj bota do serwera</a>
          } @else if (editing()) {
            <form class="mt-3" (submit)="send($event)">
              <app-discord-message [discord]="d" [(target)]="target" [values]="values()" />
              <button
                class="btn btn-primary mt-4 w-full"
                [disabled]="busy() || !canSendTo(d, target())"
              >
                Wyślij na Discorda
              </button>
              <button type="button" class="btn btn-quiet mt-2 w-full" (click)="close()">
                Wróć
              </button>
            </form>
          } @else {
            <button type="button" class="btn mt-2 w-full" (click)="editing.set(true)">
              {{ poll().discord?.sentAt ? 'Wyślij ponownie' : 'Wyślij wynik na Discorda' }}
            </button>
          }
        </div>
      }
    }
  `,
})
export class Announce {
  private readonly api = inject(Api);
  private readonly injector = inject(Injector);
  readonly poll = input.required<Poll>();
  readonly turnout = input.required<string>();
  readonly sent = output<Poll>();

  protected readonly discord = resource({ loader: () => this.api.discord() });
  protected readonly editing = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly canSendTo = canSendTo;
  protected readonly formatDate = formatDate;

  /** Zaczyna od ustawień ankiety i nie gubi poprawek, gdy pokój przyśle nowy stan. */
  protected readonly target = linkedSignal<boolean, DiscordTarget>({
    source: () => this.discord.hasValue(),
    computation: () => {
      const saved = this.poll().discord;
      if (saved) {
        const { guildId, channelId, auto, message } = saved;
        return { guildId, channelId, auto, message };
      }
      return this.discord.hasValue()
        ? defaultTarget(this.discord.value())
        : { guildId: '', channelId: '', auto: false };
    },
  });
  protected readonly values = computed<MessageValues>(() => {
    const { id, title, spin } = this.poll();
    const winner = spin?.slices.find((s) => s.optionId === spin.winnerOptionId);
    return {
      pytanie: title,
      wynik: winner?.label ?? '',
      udział: formatShare(winner?.weight ?? 0),
      frekwencja: this.turnout(),
      koło: describeWheel(spin?.slices ?? []),
      link: `${location.origin}/polls/${id}`,
    };
  });

  protected close(): void {
    this.editing.set(false);
    focusLater('announce', this.injector);
  }

  protected async send(event: Event): Promise<void> {
    event.preventDefault();
    const { guildId, channelId, message = '' } = this.target();
    this.busy.set(true);
    this.error.set('');
    try {
      this.sent.emit(await this.api.announcePoll(this.poll().id, { guildId, channelId, message }));
      this.close();
    } catch (error) {
      this.error.set(messageOf(error));
    } finally {
      this.busy.set(false);
    }
  }
}
