import { Component, inject, input, resource, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Api, messageOf } from '../../api/api';
import type { PollInput } from '../../api/models';
import { LoadFailure } from '../../shared/load-failure';
import { PollForm } from '../polls/poll-form';
import { draftOfTemplate } from './template';

@Component({
  selector: 'app-template-editor-page',
  imports: [LoadFailure, PollForm],
  template: `
    @let heading = id() ? 'Edycja szablonu' : 'Nowy szablon';
    @if (template.error(); as error) {
      <h1 class="mb-5">{{ heading }}</h1>
      <app-load-failure [error]="error" (retry)="template.reload()" />
    } @else if (template.isLoading()) {
      <h1 class="mb-5">{{ heading }}</h1>
      <p role="status">Wczytuję…</p>
    } @else {
      <app-poll-form
        [template]="true"
        [initial]="template.value()?.draft"
        [heading]="heading"
        submitLabel="Zapisz szablon"
        [busy]="busy()"
        [serverError]="error()"
        (saved)="save($event)"
      />
    }
  `,
})
export class TemplateEditorPage {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  readonly id = input<string>();

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly template = resource({
    params: () => this.id(),
    loader: async ({ params: id }) => {
      const template = await this.api.template(id);
      // Formularz pokazuje nazwę szablonu w miejscu tytułu; tytuł ankiety zostaje, jaki był.
      return {
        title: template.config.title,
        draft: { ...draftOfTemplate(template), title: template.name },
      };
    },
  });

  protected async save(input: PollInput): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    const body = {
      name: input.title,
      config: { ...input, title: this.template.value()?.title ?? '' },
    };
    try {
      const id = this.id();
      await (id ? this.api.updateTemplate(id, body) : this.api.createTemplate(body));
      await this.router.navigateByUrl('/templates');
    } catch (error) {
      this.error.set(messageOf(error));
    } finally {
      this.busy.set(false);
    }
  }
}
