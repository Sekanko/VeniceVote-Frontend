import {
  afterRenderEffect,
  Component,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { ChatMessage } from '../../api/models';
import { Avatar } from '../../shared/avatar';

const time = new Intl.DateTimeFormat('pl', { timeStyle: 'short' });

@Component({
  selector: 'app-chat',
  imports: [Avatar],
  host: { class: 'sheet flex h-112 flex-col' },
  template: `
    <h2>Rozmowa</h2>
    <ol
      #list
      class="mt-3 grow space-y-3 overflow-y-auto pr-1"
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
            <p class="wrap-anywhere whitespace-pre-line">{{ message.body }}</p>
          </div>
        </li>
      } @empty {
        <li class="text-seppia">Jeszcze nikt nic nie napisał.</li>
      }
    </ol>
    @if (error()) {
      <p role="alert" class="text-porpora mt-2">{{ error() }}</p>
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
      <button class="btn btn-primary" [disabled]="!enabled() || !draft().trim()">Wyślij</button>
    </form>
  `,
})
export class Chat {
  readonly messages = input.required<ChatMessage[]>();
  readonly enabled = input.required<boolean>();
  readonly error = input('');
  readonly sent = output<string>();

  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  protected readonly draft = signal('');
  protected follow = true;
  protected format = (ms: number) => time.format(ms);

  constructor() {
    afterRenderEffect(() => {
      this.messages();
      const list = this.list().nativeElement;
      if (this.follow) list.scrollTop = list.scrollHeight; // kto czyta starsze, zostaje przy nich
    });
  }

  protected atBottom(): boolean {
    const { scrollTop, scrollHeight, clientHeight } = this.list().nativeElement;
    return scrollHeight - scrollTop - clientHeight < 40;
  }

  protected send(event: Event): void {
    event.preventDefault();
    const body = this.draft().trim();
    if (!body || !this.enabled()) return;
    this.follow = true;
    this.sent.emit(body);
    this.draft.set('');
  }
}
