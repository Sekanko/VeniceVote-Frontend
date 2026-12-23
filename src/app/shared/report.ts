import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ReportCategory } from '../api/models';

export const CATEGORIES: { value: ReportCategory; label: string }[] = [
  { value: 'hate', label: 'Rasizm, nienawiść lub obrażanie' },
  { value: 'threats', label: 'Groźby lub nękanie' },
  { value: 'minors', label: 'Krzywdzenie dzieci' },
  { value: 'sexual', label: 'Treści seksualne lub drastyczne' },
  { value: 'privacy', label: 'Cudze dane lub wizerunek' },
  { value: 'spam', label: 'Spam lub oszustwo' },
  { value: 'other', label: 'Inne złamanie prawa lub regulaminu' },
];

/** Otwiera zgłoszenie w nowej karcie, żeby nie wychodzić z pokoju. */
@Component({
  selector: 'app-report-link',
  imports: [RouterLink],
  template: `<a
    routerLink="/report"
    [queryParams]="params()"
    target="_blank"
    class="text-seppia hover:text-porpora underline underline-offset-3"
    [attr.aria-label]="label() + ' (nowa karta)'"
    >Zgłoś</a
  >`,
})
export class ReportLink {
  readonly poll = input.required<string>();
  readonly message = input<string>();
  /** Co dokładnie zgłasza ten link, dla czytnika ekranu. */
  readonly label = input('Zgłoś ankietę');
  protected readonly params = computed(() => ({ poll: this.poll(), message: this.message() }));
}
