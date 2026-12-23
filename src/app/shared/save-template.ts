import { Component, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { Api, messageOf } from '../api/api';
import type { PollInput } from '../api/models';

/** Przycisk „Zapisz jako szablon” z pytaniem o nazwę. */
@Component({
  selector: 'app-save-template',
  template: `
    <button type="button" class="btn w-full" (click)="open()">Zapisz jako szablon</button>
    <span role="status" class="text-laguna font-semibold">{{ saved() }}</span>
    <dialog
      #dialog
      class="sheet w-[min(28rem,calc(100vw-2rem))] backdrop:bg-black/60"
      aria-labelledby="template-title"
    >
      <form (submit)="save($event)">
        <h2 id="template-title">Nowy szablon</h2>
        <label class="mt-4 block font-semibold" for="template-name">Nazwa szablonu</label>
        <input #name id="template-name" class="field mt-1" maxlength="80" required />
        @if (error()) {
          <p role="alert" class="text-allarme mt-2">{{ error() }}</p>
        }
        <div class="mt-5 flex justify-end gap-2">
          <button type="button" class="btn btn-quiet" (click)="dialog.close()">Wróć</button>
          <button class="btn btn-primary" [disabled]="busy()">Zapisz szablon</button>
        </div>
      </form>
    </dialog>
  `,
})
export class SaveTemplate {
  private readonly api = inject(Api);
  /** Zwraca aktualną treść; null, gdy formularz ma błędy. */
  readonly source = input.required<() => PollInput | null>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly name = viewChild.required<ElementRef<HTMLInputElement>>('name');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly saved = signal('');
  private config: PollInput | null = null;

  protected open(): void {
    this.config = this.source()();
    if (!this.config) return;
    this.saved.set('');
    this.error.set('');
    this.name().nativeElement.value = this.config.title.slice(0, 80);
    this.dialog().nativeElement.showModal();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    event.stopPropagation();
    if (!this.config) return;
    this.busy.set(true);
    try {
      const name = this.name().nativeElement.value;
      await this.api.createTemplate({ name, config: this.config });
      this.saved.set(`Zapisano szablon „${name.trim()}”.`);
      this.dialog().nativeElement.close();
    } catch (error) {
      this.error.set(messageOf(error));
    } finally {
      this.busy.set(false);
    }
  }
}
