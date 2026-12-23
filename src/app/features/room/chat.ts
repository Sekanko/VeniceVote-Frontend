import {
  afterRenderEffect,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { ChatMessage } from '../../api/models';
import { Avatar } from '../../shared/avatar';
import { ReportLink } from '../../shared/report';

const time = new Intl.DateTimeFormat('pl', { timeStyle: 'short' });

@Component({
  selector: 'app-chat',
  imports: [Avatar, ReportLink],
  host: { class: 'sheet flex min-h-0 flex-col' },
  template: `
    <h2>Rozmowa</h2>
    <ol
      #list
      class="scroll-cue mt-3 min-h-0 grow space-y-3 overflow-y-auto pr-1"
      role="log"
      aria-label="Wiadomości"
      tabindex="0"
      (scroll)="follow = atBottom()"
    >
      @for (message of messages(); track message.id) {
        <li class="flex gap-2">
          <app-avatar [user]="message.author" />
          <div class="min-w-0">
            <span class="font-semibold wrap-anywhere">{{ message.author.name }}</span>
            <time class="text-seppia ml-2">{{ format(message.createdAt) }}</time>
            @if (message.author.id !== me()) {
              <app-report-link
                class="ml-2"
                [poll]="poll()"
                [message]="message.id"
                [label]="'Zgłoś wiadomość: ' + message.author.name"
              />
            }
            <p class="wrap-anywhere whitespace-pre-line">{{ message.body }}</p>
          </div>
        </li>
      } @empty {
        <li class="text-seppia">Jeszcze nikt nic nie napisał.</li>
      }
    </ol>
    @if (error()) {
      <p role="alert" class="text-allarme mt-2">{{ error() }}</p>
    }
    <form class="mt-3 flex gap-2" (submit)="send($event)">
      <input
        class="field"
        aria-label="Wiadomość"
        placeholder="Napisz wiadomość"
        maxlength="500"
        autocomplete="off"
        [value]="draft()"
        (input)="draft.set($any($event.target).value)"
      />
      <button class="btn btn-primary" [disabled]="!canSend()">Wyślij</button>
    </form>
  `,
})
export class Chat {
  readonly messages = input.required<ChatMessage[]>();
  readonly me = input.required<string>();
  readonly poll = input.required<string>();
  readonly enabled = input.required<boolean>();
  readonly error = input('');
  readonly sent = output<string>();

  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  protected readonly draft = signal('');
  /** Wysłana wiadomość, która jeszcze nie wróciła z serwera. Do tego czasu tekst zostaje w polu. */
  private readonly pending = signal(false);
  protected readonly canSend = computed(
    () => this.enabled() && !this.pending() && !!this.draft().trim(),
  );
  protected follow = true;
  private lastOwn?: string;
  /** Treść ostatnio wysłanej wiadomości; zostaje po błędzie, bo echo może jeszcze przyjść. */
  private awaited = '';
  protected format = (ms: number) => time.format(ms);

  constructor() {
    effect(() => {
      const last = this.messages()
        .filter((m) => m.author.id === this.me())
        .at(-1);
      const failed = !!this.error() || !this.enabled();
      untracked(() => {
        if (this.awaited && last && last.id !== this.lastOwn) {
          if (this.draft().trim() === this.awaited) this.draft.set('');
          this.awaited = '';
          this.pending.set(false);
        } else if (failed) {
          this.pending.set(false);
        }
      });
    });
    // Ukryta lista nie ma wysokości, więc po pokazaniu albo zmianie rozmiaru wracamy na koniec.
    const observer = new ResizeObserver(() => this.scrollToEnd());
    inject(DestroyRef).onDestroy(() => observer.disconnect());
    afterRenderEffect(() => observer.observe(this.list().nativeElement));
    afterRenderEffect(() => {
      this.messages();
      this.scrollToEnd();
    });
  }

  private scrollToEnd(): void {
    const list = this.list().nativeElement;
    if (this.follow) list.scrollTop = list.scrollHeight; // kto czyta starsze, zostaje przy nich
  }

  protected atBottom(): boolean {
    const { scrollTop, scrollHeight, clientHeight } = this.list().nativeElement;
    return scrollHeight - scrollTop - clientHeight < 40;
  }

  protected send(event: Event): void {
    event.preventDefault();
    const body = this.draft().trim();
    if (!this.canSend()) return;
    this.follow = true;
    this.lastOwn = this.messages()
      .filter((m) => m.author.id === this.me())
      .at(-1)?.id;
    this.awaited = body;
    this.pending.set(true);
    this.sent.emit(body);
  }
}
