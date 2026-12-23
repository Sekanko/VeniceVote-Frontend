import { Component, computed, inject, input, resource, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Api, messageOf } from '../../api/api';
import type { PollInput } from '../../api/models';
import { LoadFailure } from '../../shared/load-failure';
import { draftOf } from '../../shared/poll';
import { draftOfTemplate } from '../templates/template';
import { PollForm } from './poll-form';

/** Nowa ankieta (pusta, z szablonu albo z kopii) i edycja istniejącej. */
@Component({
  selector: 'app-editor-page',
  imports: [LoadFailure, PollForm],
  template: `
    @let heading = id() ? 'Edycja ankiety' : 'Nowa ankieta';
    @if (draft.error(); as error) {
      <h1 class="mb-5">{{ heading }}</h1>
      <app-load-failure [error]="error" (retry)="draft.reload()" />
    } @else if (draft.isLoading()) {
      <h1 class="mb-5">{{ heading }}</h1>
      <p role="status">Wczytuję…</p>
    } @else {
      <app-poll-form
        [initial]="draft.value() ?? undefined"
        [heading]="heading"
        [submitLabel]="id() ? 'Zapisz zmiany' : 'Rozpocznij głosowanie'"
        [busy]="busy()"
        [serverError]="error()"
        (saved)="save($event)"
      />
    }
  `,
})
export class EditorPage {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  readonly id = input<string>();
  readonly from = input<string>();
  readonly template = input<string>();

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  private readonly source = computed(() => ({
    poll: this.id() ?? this.from(),
    template: this.template(),
  }));
  protected readonly draft = resource({
    params: () => this.source(),
    loader: async ({ params }) => {
      if (params.poll) return draftOf(await this.api.poll(params.poll));
      if (params.template) return draftOfTemplate(await this.api.template(params.template));
      return null;
    },
  });

  protected async save(input: PollInput): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      const id = this.id();
      const poll = id ? await this.api.updatePoll(id, input) : await this.api.createPoll(input);
      await this.router.navigate(['/polls', poll.id], { replaceUrl: true });
    } catch (error) {
      this.error.set(messageOf(error));
    } finally {
      this.busy.set(false);
    }
  }
}
