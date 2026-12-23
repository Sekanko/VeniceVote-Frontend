import {
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  viewChild,
  afterNextRender,
} from '@angular/core';
import type { Discord, DiscordTarget } from '../api/models';
import { canSendTo, FIELDS, MAX_MESSAGE, MessageValues, preview } from './discord';

/** Kanał i treść wiadomości z podglądem. Używa go kreator ankiety i pokój. */
@Component({
  selector: 'app-discord-message',
  host: { class: '@container block' },
  template: `
    <div class="grid gap-x-10 gap-y-4 @2xl:grid-cols-2">
      <div>
        <label class="block font-semibold" for="discord-channel">Kanał</label>
        <select id="discord-channel" class="field mt-1" (change)="pick($any($event.target).value)">
          <option value="" disabled [selected]="!known()">Wybierz kanał</option>
          @for (server of discord().servers; track server.id) {
            <optgroup [label]="server.name">
              @for (channel of server.channels; track channel.id) {
                <option
                  [value]="server.id + '/' + channel.id"
                  [selected]="server.id === target().guildId && channel.id === target().channelId"
                >
                  #{{ channel.name }}
                </option>
              }
            </optgroup>
          }
        </select>
        @for (server of discord().servers; track server.id) {
          @if (server.problem) {
            <p class="text-allarme mt-1">{{ server.name }}: {{ server.problem }}</p>
          }
        }

        <fieldset class="mt-4">
          <legend class="font-semibold">Wiadomość</legend>
          <div class="mt-1 flex flex-wrap gap-2">
            <label class="chip">
              <input
                type="radio"
                name="discord-message"
                class="sr-only"
                [checked]="!custom()"
                (change)="useReady()"
              />Gotowa
            </label>
            <label class="chip">
              <input
                type="radio"
                name="discord-message"
                class="sr-only"
                [checked]="custom()"
                (change)="write()"
              />Własna
            </label>
          </div>
        </fieldset>
        @if (custom()) {
          <p class="text-seppia mt-2">
            Kliknij, aby wstawić do treści. Przy wysyłaniu zamieni się na dane:
          </p>
          <div class="mt-1 flex flex-wrap gap-2">
            @for (field of fields; track field.name) {
              <button type="button" class="chip" [title]="field.hint" (click)="insert(field.name)">
                {{ '{' + field.name + '}' }}
              </button>
            }
          </div>
        }
      </div>
      <div class="space-y-4">
        @if (custom()) {
          <div>
            <label class="block font-semibold" for="discord-text">Treść wiadomości</label>
            <textarea
              #text
              id="discord-text"
              class="field mt-1 block"
              rows="4"
              [attr.maxlength]="max"
              [value]="target().message ?? ''"
              (input)="change($any($event.target).value)"
            ></textarea>
          </div>
        }
        <div>
          <p class="font-semibold">{{ previewLabel() }}</p>
          <div
            class="border-laguna bg-campo mt-1 border-l-4 px-3 py-2 wrap-anywhere whitespace-pre-line"
            data-testid="discord-preview"
          >
            @for (part of parts(); track $index) {
              <span [class.font-bold]="part.bold" [textContent]="part.text"></span>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DiscordMessage {
  private readonly injector = inject(Injector);
  readonly discord = input.required<Discord>();
  readonly target = model.required<DiscordTarget>();
  readonly values = input.required<MessageValues>();
  readonly previewLabel = input('Podgląd');

  private readonly text = viewChild<ElementRef<HTMLTextAreaElement>>('text');
  protected readonly fields = FIELDS;
  protected readonly max = MAX_MESSAGE;
  protected readonly custom = linkedSignal<string, boolean>({
    source: () => this.target().message ?? '',
    // Wyczyszczone pole nie zamyka edycji.
    computation: (message, previous) => !!message || !!previous?.value,
  });
  protected readonly known = computed(() => canSendTo(this.discord(), this.target()));
  protected readonly parts = computed(() =>
    preview(this.target().message?.trim() || this.discord().defaultMessage, this.values()),
  );

  protected pick(value: string): void {
    const [guildId, channelId] = value.split('/');
    this.target.update((t) => ({ ...t, guildId, channelId }));
  }

  protected change(message: string): void {
    this.target.update((t) => ({ ...t, message }));
  }

  protected useReady(): void {
    this.change('');
    this.custom.set(false);
  }

  /** Własną wiadomość zaczyna się od gotowej, żeby było widać, jak działają pola. */
  protected write(): void {
    this.change(this.discord().defaultMessage);
  }

  protected insert(name: string): void {
    const element = this.text()!.nativeElement;
    const { selectionStart: start, selectionEnd: end, value } = element;
    const field = `{${name}}`;
    const message = value.slice(0, start) + field + value.slice(end);
    if (message.length > MAX_MESSAGE) return;
    this.change(message);
    afterNextRender(
      () => {
        element.focus();
        element.setSelectionRange(start + field.length, start + field.length);
      },
      { injector: this.injector },
    );
  }
}
