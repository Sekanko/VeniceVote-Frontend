import { Component, inject, Injector, input, output, signal } from '@angular/core';
import { Api, messageOf } from '../api/api';
import { FocusOnShow, focusLater } from '../core/focus';

/** Odrzucenie zaproszenia, z potwierdzeniem w miejscu przycisku. */
@Component({
  selector: 'app-decline',
  imports: [FocusOnShow],
  host: { class: 'block' },
  template: `
    @if (confirming()) {
      <p appFocusOnShow>Odrzucić zaproszenie? Właściciel zobaczy, że nie głosujesz.</p>
      <div class="mt-2 flex flex-wrap gap-2">
        <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="decline()">
          Tak, odrzuć
        </button>
        <button type="button" class="btn btn-quiet" (click)="keep()">Wróć</button>
      </div>
    } @else {
      <button
        type="button"
        class="btn btn-quiet"
        [id]="'decline-' + poll().id"
        [attr.aria-label]="'Odrzuć zaproszenie: ' + poll().title"
        (click)="confirming.set(true)"
      >
        Odrzuć
      </button>
    }
    @if (error()) {
      <p role="alert" class="text-allarme mt-2 font-semibold">{{ error() }}</p>
    }
  `,
})
export class Decline {
  private readonly api = inject(Api);
  private readonly injector = inject(Injector);
  readonly poll = input.required<{ id: string; title: string }>();
  readonly declined = output<void>();

  protected readonly confirming = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected keep(): void {
    this.confirming.set(false);
    focusLater('decline-' + this.poll().id, this.injector);
  }

  protected async decline(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.declinePoll(this.poll().id);
      this.declined.emit();
    } catch (error) {
      this.error.set(messageOf(error));
    } finally {
      this.busy.set(false);
    }
  }
}
