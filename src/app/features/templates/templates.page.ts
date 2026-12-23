import { Component, inject, Injector, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, messageOf } from '../../api/api';
import type { Template } from '../../api/models';
import { FocusOnShow, focusLater } from '../../core/focus';
import { describeRule, plural } from '../../shared/poll';

@Component({
  selector: 'app-templates-page',
  imports: [RouterLink, FocusOnShow],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 id="templates" tabindex="-1">Szablony</h1>
      <a routerLink="/templates/new" class="btn">Nowy szablon</a>
    </div>
    @if (templates.error() || error(); as problem) {
      <p role="alert" class="text-porpora mt-4">{{ messageOf(problem) }}</p>
    }
    @if (templates.hasValue()) {
      <ul class="mt-6 grid gap-4 md:grid-cols-2">
        @for (t of templates.value(); track t.id) {
          <li class="sheet flex flex-col gap-2">
            <h2 class="wrap-anywhere">{{ t.name }}</h2>
            <p class="wrap-anywhere">{{ optionsOf(t) }}</p>
            <p class="text-seppia">
              Głosy: {{ describeRule(t.config.voteRule) }}. {{ people(t.participants.length) }}.
            </p>
            <div class="mt-auto flex flex-wrap gap-2 pt-2">
              <a
                class="btn btn-primary"
                routerLink="/polls/new"
                [queryParams]="{ template: t.id }"
                [attr.aria-label]="'Użyj szablonu ' + t.name"
                >Użyj</a
              >
              <a
                class="btn btn-quiet"
                [routerLink]="['/templates', t.id, 'edit']"
                [attr.aria-label]="'Edytuj szablon ' + t.name"
                >Edytuj</a
              >
              @if (deleting() === t.id) {
                <p class="w-full" appFocusOnShow>Usunąć ten szablon? Nie da się tego cofnąć.</p>
                <button type="button" class="btn" (click)="remove(t)">Usuń na stałe</button>
                <button type="button" class="btn btn-quiet" (click)="keep()">Zostaw</button>
              } @else {
                <button
                  type="button"
                  class="btn btn-quiet"
                  [attr.aria-label]="'Usuń szablon ' + t.name"
                  (click)="deleting.set(t.id)"
                >
                  Usuń
                </button>
              }
            </div>
          </li>
        } @empty {
          <li>
            Nie masz jeszcze szablonów. Zapiszesz je w kreatorze ankiety albo z zakończonego
            głosowania.
          </li>
        }
      </ul>
    } @else if (templates.isLoading()) {
      <p role="status" class="mt-6">Wczytuję…</p>
    }
  `,
})
export class TemplatesPage {
  private readonly api = inject(Api);
  private readonly injector = inject(Injector);
  protected readonly templates = resource({ loader: () => this.api.templates() });
  protected readonly deleting = signal<string | null>(null);
  protected readonly error = signal<unknown>(null);
  protected readonly messageOf = messageOf;
  protected readonly describeRule = describeRule;

  protected people = (n: number) => plural(n, 'osoba', 'osoby', 'osób');
  protected optionsOf = (t: Template) =>
    t.config.options.map((o) => (o.percent ? `${o.label} (${o.percent}%)` : o.label)).join(', ');

  protected keep(): void {
    this.deleting.set(null);
    focusLater('templates', this.injector);
  }

  protected async remove(template: Template): Promise<void> {
    this.error.set(null);
    try {
      await this.api.deleteTemplate(template.id);
      this.templates.reload();
    } catch (error) {
      this.error.set(error);
    }
    this.keep();
  }
}
