import { Component, computed, input, model } from '@angular/core';
import type { VoteRule } from '../api/models';

/** Wybór dozwolonych liczb głosów, np. 1, 3 albo wszystkie naraz. */
@Component({
  selector: 'app-rule-editor',
  template: `
    <div class="flex flex-wrap gap-2" role="group" [attr.aria-label]="label()">
      @for (n of numbers(); track n) {
        <label class="chip">
          <input
            type="checkbox"
            class="sr-only"
            [checked]="rule().counts.includes(n)"
            (change)="toggle(n)"
          />{{ n }}
        </label>
      }
      <label class="chip">
        <input type="checkbox" class="sr-only" [checked]="rule().all" (change)="toggleAll()" />
        Wszystkie naraz
      </label>
    </div>
  `,
})
export class RuleEditor {
  readonly rule = model.required<VoteRule>();
  readonly max = input.required<number>();
  readonly label = input('Ile głosów można oddać');
  protected readonly numbers = computed(() => Array.from({ length: this.max() }, (_, i) => i + 1));

  protected toggle(n: number): void {
    this.rule.update((rule) => ({
      ...rule,
      counts: rule.counts.includes(n)
        ? rule.counts.filter((c) => c !== n)
        : [...rule.counts, n].sort((a, b) => a - b),
    }));
  }

  protected toggleAll(): void {
    this.rule.update((rule) => ({ ...rule, all: !rule.all }));
  }
}
