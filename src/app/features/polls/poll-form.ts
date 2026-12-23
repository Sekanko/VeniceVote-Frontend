import {
  Component,
  computed,
  inject,
  Injector,
  input,
  linkedSignal,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { map, startWith } from 'rxjs';
import type { DiscordTarget, OptionInput, PollInput, User, VoteRule } from '../../api/models';
import { focusLater } from '../../core/focus';
import { Session } from '../../core/session';
import { Avatar } from '../../shared/avatar';
import { MessageValues } from '../../shared/discord';
import { describeRule, formatShare, inputOf, PollDraft } from '../../shared/poll';
import { RuleEditor } from '../../shared/rule-editor';
import { SaveTemplate } from '../../shared/save-template';
import { UserPicker } from '../../shared/user-picker';
import { DiscordSection } from './discord-section';

type SpecialForm = FormGroup<{ label: FormControl<string>; percent: FormControl<number | null> }>;

const MAX_BASIC = 30;
const MAX_SPECIAL = 10;

@Component({
  selector: 'app-poll-form',
  imports: [ReactiveFormsModule, Avatar, DiscordSection, RuleEditor, SaveTemplate, UserPicker],
  templateUrl: './poll-form.html',
})
export class PollForm implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly injector = inject(Injector);
  private readonly me = inject(Session).user;

  readonly initial = input<PollDraft>();
  /** Szablon ma nazwę zamiast tytułu i może nie mieć osób. */
  readonly template = input(false);
  readonly heading = input.required<string>();
  readonly submitLabel = input.required<string>();
  readonly busy = input(false);
  readonly serverError = input('');
  readonly saved = output<PollInput>();

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(120), notBlank]],
    basic: this.fb.array<FormControl<string>>([]),
    special: this.fb.array<SpecialForm>([]),
  });
  private readonly value = toSignal(
    this.form.valueChanges.pipe(
      startWith(null),
      map(() => this.form.getRawValue()),
    ),
    { initialValue: this.form.getRawValue() },
  );

  protected readonly rule = linkedSignal<VoteRule>(
    () => this.initial()?.voteRule ?? { counts: [1], all: false },
  );
  protected readonly people = linkedSignal<PollDraft['participants']>(
    () => this.initial()?.participants ?? (this.me() ? [{ user: this.me()! }] : []),
  );
  protected readonly isPublic = linkedSignal(() => !!this.initial()?.public);
  protected readonly discord = linkedSignal<DiscordTarget | undefined>(
    () => this.initial()?.discord,
  );
  private readonly discordSection = viewChild.required(DiscordSection);
  /** Zmyślony wynik do podglądu wiadomości: wygrywa pierwsza opcja, głosują trzy osoby z czterech. */
  protected readonly sample = computed<MessageValues>(() => {
    const { title, basic } = this.value();
    const labels = basic.filter((label) => label.trim());
    const [first = 'Pierwsza opcja', second = 'Druga opcja'] = labels;
    return {
      pytanie: (!this.template() && title.trim()) || 'Pytanie z ankiety',
      wynik: first,
      udział: formatShare(2 / 3),
      frekwencja: '75% (3 z 4 uprawnionych)',
      koło: `${first} ${formatShare(2 / 3)}, ${second} ${formatShare(1 / 3)}`,
      link: `${location.origin}/polls/…`,
    };
  });
  protected readonly editingRuleOf = signal<string | null>(null);
  protected readonly problem = signal('');
  protected readonly describeRule = describeRule;

  protected readonly peopleIds = computed(() => this.people().map((p) => p.user.id));
  /** Liczymy tylko wypełnione pola: puste i tak pomijamy przy zapisie. */
  protected readonly basicCount = computed(
    () => this.value().basic.filter((label) => label.trim()).length,
  );
  protected readonly specialShare = computed(() =>
    this.value().special.reduce((sum, o) => sum + (Number(o.percent) || 0), 0),
  );
  /** Opcje dodatkowe otwieramy od razu, gdy coś w nich jest. */
  protected readonly extrasOpen = linkedSignal(() => {
    const draft = this.initial();
    return !!draft && (draft.options.some((o) => o.kind === 'special') || !isSimple(draft));
  });

  get basic(): FormArray<FormControl<string>> {
    return this.form.controls.basic;
  }
  get special(): FormArray<SpecialForm> {
    return this.form.controls.special;
  }

  ngOnInit(): void {
    const draft = this.initial();
    this.form.controls.title.setValue(draft?.title ?? '');
    for (const option of draft?.options ?? []) {
      if (option.kind === 'special') this.addSpecial(option.label, option.percent);
      else this.addBasic(option.label);
    }
    while (this.basic.length < 2) this.addBasic();
  }

  protected canAddBasic = () => this.basic.length < MAX_BASIC;
  protected canAddSpecial = () => this.special.length < MAX_SPECIAL;

  protected addBasic(label = ''): void {
    this.basic.push(this.fb.control(label, Validators.maxLength(80)));
  }

  protected addSpecial(label = '', percent: number | null = 10): void {
    this.special.push(
      this.fb.group({
        label: [label, [Validators.required, Validators.maxLength(80), notBlank]],
        percent: this.fb.control<number | null>(percent, [
          Validators.required,
          Validators.min(1),
          Validators.max(99),
          Validators.pattern(/^\d+$/),
        ]),
      }),
    );
  }

  /** Enter w ostatniej opcji dodaje następną, zamiast wysyłać formularz. */
  protected nextOption(event: Event, index: number): void {
    event.preventDefault();
    if (index === this.basic.length - 1 && this.canAddBasic()) this.addBasic();
    focusLater(`option-${index + 1}`, this.injector);
  }

  protected removeOption(index: number): void {
    this.basic.removeAt(index);
    focusLater(`option-${Math.min(index, this.basic.length - 1)}`, this.injector);
  }
  protected removeSpecial(index: number): void {
    this.special.removeAt(index);
    focusLater('add-special', this.injector);
  }

  protected addPerson(user: User): void {
    this.people.update((people) => [...people, { user }]);
  }
  protected removePerson(user: User): void {
    this.people.update((people) => people.filter((p) => p.user.id !== user.id));
    focusLater('person', this.injector);
  }
  protected setRuleOf(user: User, voteRule: VoteRule | undefined): void {
    this.people.update((people) =>
      people.map((p) => (p.user.id === user.id ? { ...p, voteRule } : p)),
    );
  }

  /** Zwraca gotową ankietę albo pokazuje, co poprawić. */
  protected readonly collect = (): PollInput | null => {
    this.form.markAllAsTouched();
    const { title, basic, special } = this.form.getRawValue();
    const options: OptionInput[] = [
      ...basic.filter((l) => l.trim()).map((label) => ({ label, kind: 'basic' as const })),
      ...special.map((o) => ({
        label: o.label,
        kind: 'special' as const,
        percent: Number(o.percent),
      })),
    ];
    const count = this.basicCount();
    const fit = (rule: VoteRule): VoteRule => ({
      ...rule,
      counts: rule.counts.filter((n) => n <= count),
    });
    const empty = (rule: VoteRule) => !rule.all && !fit(rule).counts.length;

    let problem = '';
    if (count < 2) problem = 'Wpisz co najmniej 2 opcje.';
    else if (this.special.invalid) {
      problem = 'Każda opcja specjalna potrzebuje nazwy i udziału od 1 do 99%.';
      this.extrasOpen.set(true);
    } else if (this.specialShare() > 99) {
      problem = 'Opcje specjalne mogą zajmować łącznie najwyżej 99% koła.';
      this.extrasOpen.set(true);
    } else if (empty(this.rule())) {
      problem = 'Wybierz, ile głosów można oddać.';
      this.extrasOpen.set(true);
    } else if (this.people().some((p) => p.voteRule && empty(p.voteRule))) {
      problem = 'Jedna z osób nie może oddać żadnego głosu. Popraw jej zasadę.';
    } else if (!this.discordSection().valid()) problem = 'Wybierz kanał na Discordzie.';
    this.problem.set(problem);
    if (problem) return null;
    return inputOf({
      title,
      options,
      voteRule: fit(this.rule()),
      public: this.isPublic(),
      discord: this.discord(),
      participants: this.people().map((p) => ({
        user: p.user,
        voteRule: p.voteRule && fit(p.voteRule),
      })),
    });
  };

  protected submit(): void {
    const input = this.collect();
    if (!input) return;
    if (this.form.controls.title.invalid) {
      this.problem.set(this.template() ? 'Wpisz nazwę szablonu.' : 'Wpisz tytuł ankiety.');
      return;
    }
    if (!this.template() && !input.public && !input.participants.length) {
      this.problem.set('Przypisz co najmniej jedną osobę albo ustaw głosowanie jako publiczne.');
      return;
    }
    this.saved.emit(input);
  }
}

function notBlank(control: { value: string }): { blank: true } | null {
  return control.value.trim() ? null : { blank: true };
}

const isSimple = (draft: PollDraft) =>
  !draft.voteRule.all && draft.voteRule.counts.length === 1 && draft.voteRule.counts[0] === 1;
