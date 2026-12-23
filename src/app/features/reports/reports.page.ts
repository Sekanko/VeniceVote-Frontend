import { Component, computed, inject, input, output, resource, signal } from '@angular/core';
import { Api, messageOf } from '../../api/api';
import type { Report, ReportDecision } from '../../api/models';
import { FocusOnShow } from '../../core/focus';
import { LoadFailure } from '../../shared/load-failure';
import { formatDate } from '../../shared/poll';
import { CATEGORIES } from '../../shared/report';

/** Jedno zgłoszenie w panelu administratora, z decyzją albo miejscem na nią. */
@Component({
  selector: 'app-report-card',
  imports: [FocusOnShow],
  host: { class: 'sheet block space-y-3' },
  template: `
    @let r = report();
    <h3 class="text-lg">Nr {{ r.number }}: {{ category() }}</h3>
    <p class="text-seppia">
      {{ date(r.createdAt) }}, zgłasza: {{ r.name || 'nie podano'
      }}{{ r.email ? ', ' + r.email : '' }}
    </p>
    <p class="wrap-anywhere whitespace-pre-line">{{ r.reason }}</p>
    <div class="border-oro bg-campo border-l-4 px-4 py-2">
      <p class="text-seppia">
        {{ r.author ? 'Napisał(a): ' + r.author : 'Autor nieznany' }}
      </p>
      <p class="wrap-anywhere whitespace-pre-line">
        {{
          r.content ||
            (r.hasTarget
              ? 'Tej treści już nie było w chwili zgłoszenia.'
              : 'Treść trzeba znaleźć ręcznie.')
        }}
      </p>
      <p class="text-seppia mt-1 wrap-anywhere whitespace-pre-line">{{ r.location }}</p>
    </div>
    @if (r.decision) {
      <p>
        <strong>{{
          r.decision === 'rejected' ? 'Odrzucone' : r.removed ? 'Treść usunięta' : 'Uznane'
        }}</strong>: <span class="wrap-anywhere whitespace-pre-line">{{ r.statement }}</span>
      </p>
    } @else {
      <div>
        <label class="font-semibold" [for]="'statement-' + r.number">Uzasadnienie</label>
        <textarea
          class="field mt-1"
          rows="3"
          maxlength="2000"
          [id]="'statement-' + r.number"
          [attr.aria-describedby]="'hint-' + r.number"
          [value]="statement()"
          (input)="statement.set($any($event.target).value)"
        ></textarea>
        <p class="text-seppia" [id]="'hint-' + r.number">
          Podaj przepis albo punkt regulaminu i dlaczego treść go łamie lub nie. Zobaczy to autor
          usuniętej treści i zgłaszający, więc nie pisz, kto zgłosił.
        </p>
      </div>
      @if (error()) {
        <p role="alert" class="text-allarme font-semibold">{{ error() }}</p>
      }
      @if (confirming()) {
        <p appFocusOnShow>{{ consequences() }}</p>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="busy()"
            (click)="decide('upheld')"
          >
            {{ r.hasTarget ? 'Tak, usuń' : 'Tak, uznaj' }}
          </button>
          <button type="button" class="btn btn-quiet" (click)="confirming.set(false)">Wróć</button>
        </div>
      } @else {
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="busy() || !justified()"
            (click)="confirming.set(true)"
          >
            {{ r.hasTarget ? 'Usuń treść' : 'Uznaj zgłoszenie' }}
          </button>
          <button
            type="button"
            class="btn"
            [disabled]="busy() || !justified()"
            (click)="decide('rejected')"
          >
            Odrzuć zgłoszenie
          </button>
        </div>
      }
    }
  `,
})
export class ReportCard {
  private readonly api = inject(Api);
  readonly report = input.required<Report>();
  readonly decided = output<void>();

  protected readonly date = formatDate;
  protected readonly statement = signal('');
  protected readonly justified = computed(() => this.statement().trim().length >= 10);
  protected readonly confirming = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly category = computed(
    () => CATEGORIES.find((c) => c.value === this.report().category)?.label,
  );
  protected readonly consequences = computed(() => {
    const { hasTarget, wholePoll } = this.report();
    if (!hasTarget) return 'Zgłaszający dostanie decyzję. Samą treść usuń ręcznie.';
    return wholePoll
      ? 'Usunąć całą ankietę razem z głosami i rozmową? Tego nie da się cofnąć.'
      : 'Usunąć tę wiadomość? Tego nie da się cofnąć.';
  });

  protected async decide(decision: ReportDecision): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.decideReport(this.report().number, { decision, statement: this.statement() });
      this.decided.emit();
    } catch (error) {
      this.error.set(messageOf(error));
    } finally {
      this.busy.set(false);
    }
  }
}

@Component({
  selector: 'app-reports-page',
  imports: [LoadFailure, ReportCard],
  template: `
    <h1 id="reports" tabindex="-1">Zgłoszenia treści</h1>
    <p class="mt-2 max-w-prose">
      Od chwili zgłoszenia wiesz o treści, więc oczywiście nielegalną usuń niezwłocznie. Gdy grozi
      ona czyjemuś życiu lub bezpieczeństwu, zawiadom też policję. Konto autora zablokujesz w panelu
      SekankoAuth.
    </p>
    @if (reports.error(); as error) {
      <app-load-failure class="mt-6" [error]="error" (retry)="reports.reload()" />
    } @else if (reports.hasValue()) {
      <h2 class="mt-8">Do rozpatrzenia: {{ open().length }}</h2>
      <ul class="mt-3 grid items-start gap-4 lg:grid-cols-2">
        @for (report of open(); track report.number) {
          <li><app-report-card [report]="report" (decided)="reports.reload()" /></li>
        }
      </ul>
      @if (closed().length) {
        <h2 class="mt-10">Rozpatrzone</h2>
        <ul class="mt-3 grid items-start gap-4 lg:grid-cols-2">
          @for (report of closed(); track report.number) {
            <li><app-report-card [report]="report" /></li>
          }
        </ul>
      }
    } @else {
      <p role="status" class="mt-6">Wczytuję…</p>
    }
  `,
})
export class ReportsPage {
  private readonly api = inject(Api);
  protected readonly reports = resource({ loader: () => this.api.reports() });
  protected readonly open = computed(() => this.reports.value()?.filter((r) => !r.decision) ?? []);
  protected readonly closed = computed(() => this.reports.value()?.filter((r) => r.decision) ?? []);
}
