import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  Injector,
  linkedSignal,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, messageOf } from '../../api/api';
import type { Poll, PollInput, User } from '../../api/models';
import { FocusOnShow, focusLater } from '../../core/focus';
import { Motion } from '../../core/motion';
import { Session } from '../../core/session';
import { Sound } from '../../core/sound';
import { Avatar } from '../../shared/avatar';
import { describeTurnout, draftOf, formatShare, inputOf, mustVote } from '../../shared/poll';
import { ReportLink } from '../../shared/report';
import { SaveTemplate } from '../../shared/save-template';
import { endOf, previewSlices } from '../wheel/geometry';
import { scoreOf } from '../wheel/score';
import { paintOf, Wheel } from '../wheel/wheel';
import { Announce } from './announce';
import { Chat } from './chat';
import { RoomConnection } from './connection';
import { ResultDialog } from './result-dialog';

type Phase = 'syncing' | 'gathering' | 'countdown' | 'spinning' | 'done' | 'cancelled';

/** Kafelek widoczny na telefonie i tablecie; na szerokim ekranie widać wszystkie. */
type Tab = 'wheel' | 'council' | 'chat' | 'owner';

type OwnerAction = 'spin' | 'close' | 'cancel';

@Component({
  selector: 'app-room',
  imports: [
    RouterLink,
    Announce,
    Avatar,
    Chat,
    FocusOnShow,
    ReportLink,
    ResultDialog,
    SaveTemplate,
    Wheel,
  ],
  templateUrl: './room.html',
})
export class RoomView implements OnInit {
  private readonly api = inject(Api);
  private readonly destroyed = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly sound = inject(Sound);
  protected readonly motion = inject(Motion);
  protected readonly me = inject(Session).user;
  readonly initial = input.required<Poll>();
  /** Ktoś właśnie przypisał mnie do tej ankiety: najpierw trzeba zagłosować. */
  readonly ballotDue = output<Poll>();

  protected readonly connection = signal<RoomConnection | null>(null);
  protected readonly poll = computed(() => this.connection()?.poll() ?? this.initial());
  protected readonly status = computed(() => this.connection()?.status() ?? 'connecting');

  /** Zmienia się tylko na granicach faz, a nie co klatkę. */
  private readonly time = signal(0);
  protected readonly now = (): number => this.connection()!.clock.now();
  /** Obrót koła pokazujemy dopiero, gdy znamy czas serwera. */
  protected readonly spin = computed(() =>
    this.connection()?.clock.synced() ? this.poll().spin : undefined,
  );
  /** Każda zmiana ankiety przysyła nowy obiekt, ale losowanie jest jedno, więc dźwięki planujemy raz. */
  private readonly score = computed(
    () => {
      const spin = this.spin();
      return spin ? scoreOf(spin) : [];
    },
    { equal: (a, b) => a[0]?.at === b[0]?.at },
  );
  protected readonly phase = computed<Phase>(() => {
    if (this.poll().status === 'cancelled') return 'cancelled';
    if (!this.poll().spin) return 'gathering';
    const spin = this.spin();
    if (!spin) return 'syncing';
    const now = Math.max(this.time(), this.now());
    return now < spin.startAt ? 'countdown' : now < endOf(spin) ? 'spinning' : 'done';
  });
  protected readonly secondsLeft = computed(() => {
    this.time();
    return Math.max(1, Math.ceil((this.spin()!.startAt - this.now()) / 1000));
  });

  protected readonly slices = computed(
    () => this.poll().spin?.slices ?? previewSlices(this.poll()),
  );
  protected readonly winner = computed(() => {
    const spin = this.poll().spin;
    return spin?.slices.find((s) => s.optionId === spin.winnerOptionId);
  });
  /** Kto czekał w pokoju albo widział koło w ruchu, dostaje okno z wynikiem. W historii wynik jest po prostu na stronie. */
  private readonly witnessed = signal(false);
  protected readonly dismissed = signal(false);
  protected readonly showResult = computed(
    () => this.phase() === 'done' && this.witnessed() && !this.dismissed(),
  );

  protected readonly council = computed(() => {
    const poll = this.poll();
    const seats = new Map((this.connection()?.seats() ?? []).map((s) => [s.user.id, s]));
    const labels = new Map(poll.options.map((o) => [o.id, o.label]));
    return poll.participants.map((p) => {
      const seat = seats.get(p.user.id);
      return {
        user: p.user,
        hasVoted: p.hasVoted,
        present: !!seat,
        ready: !!seat?.ready,
        choices: (p.optionIds ?? []).map((id) => labels.get(id)).join(', '),
      };
    });
  });
  protected readonly spectators = computed(() => {
    const players = new Set(this.poll().participants.map((p) => p.user.id));
    return (this.connection()?.seats() ?? []).map((s) => s.user).filter((u) => !players.has(u.id));
  });

  protected readonly isOwner = computed(() => this.poll().owner.id === this.me()?.id);
  protected readonly mine = computed(() =>
    this.council().find((p) => p.user.id === this.me()?.id && p.hasVoted),
  );
  protected readonly voteCount = computed(() => this.council().filter((p) => p.hasVoted).length);
  protected readonly turnout = computed(() =>
    describeTurnout(this.voteCount(), this.poll().eligibleCount),
  );
  protected readonly waitingFor = computed(() => {
    const council = this.council();
    const names = (list: { user: User }[]) => list.map((p) => p.user.name).join(', ');
    const voters = council.filter((p) => p.hasVoted);
    if (this.poll().status === 'voting') {
      const missing = council.filter((p) => !p.hasVoted);
      if (!council.length)
        return this.poll().public ? 'Czekamy, aż ktoś dołączy.' : 'Nikt nie jest zaproszony.';
      if (missing.length) return `Czekamy na głosy: ${names(missing)}.`;
    }
    const undecided = voters.filter((p) => p.present && !p.ready);
    if (undecided.length) return `Czekamy na gotowość: ${names(undecided)}.`;
    if (!voters.some((p) => p.present)) return 'Czekamy, aż ktoś z głosujących wejdzie do pokoju.';
    return 'Wszyscy gotowi.';
  });

  protected readonly tab = signal<Tab>('wheel');
  protected readonly tabs = computed(() => {
    const tabs: { id: Tab; label: string }[] = [
      { id: 'wheel', label: 'Koło' },
      { id: 'council', label: 'Rada' },
      { id: 'chat', label: 'Rozmowa' },
    ];
    return this.isOwner() ? [...tabs, { id: 'owner' as const, label: 'Ankieta' }] : tabs;
  });
  protected readonly messages = computed(() => this.connection()?.messages() ?? []);
  private readonly readUntil = signal(0);
  protected readonly unread = computed(() => {
    const me = this.me()?.id;
    return this.messages().filter((m) => m.createdAt > this.readUntil() && m.author.id !== me)
      .length;
  });

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly confirming = linkedSignal<string, OwnerAction | null>({
    source: () => this.poll().status,
    computation: () => null,
  });
  /** Co się stanie po potwierdzeniu, z nazwiskami osób, na które nie czekamy. */
  protected readonly consequences = computed(() => {
    const action = this.confirming();
    if (action === 'close')
      return 'Kto jeszcze nie zagłosował, straci tę możliwość. Koło ruszy, gdy obecni będą gotowi.';
    if (action === 'cancel') return 'Ankieta zakończy się bez losowania. Nie da się tego cofnąć.';
    const missing = this.council().filter((p) => !p.hasVoted);
    const skipped = missing.length
      ? ` Bez głosu zostaną: ${missing.map((p) => p.user.name).join(', ')}.`
      : '';
    return `Koło ruszy od razu u wszystkich, bez czekania na gotowość.${skipped}`;
  });
  protected readonly labels: Record<OwnerAction, string> = {
    spin: 'Zakręć teraz',
    close: 'Zamknij głosowanie',
    cancel: 'Anuluj ankietę',
  };
  protected readonly copied = signal('');
  protected readonly share = formatShare;
  protected readonly paint = paintOf;

  constructor() {
    // Budzik na najbliższą granicę fazy; w odliczaniu co sekundę.
    effect((onCleanup) => {
      const spin = this.spin();
      const phase = this.phase();
      this.time();
      if (phase === 'gathering' || phase === 'countdown' || phase === 'spinning')
        this.witnessed.set(true);
      if (!spin || (phase !== 'countdown' && phase !== 'spinning')) return;
      const left = (phase === 'countdown' ? spin.startAt : endOf(spin)) - this.now();
      const wait = phase === 'countdown' ? left % 1000 || 1000 : left;
      const timer = setTimeout(() => this.time.set(this.now()), Math.max(4, wait + 2));
      onCleanup(() => clearTimeout(timer));
    });
    effect((onCleanup) => {
      const score = this.score(); // pusty, dopóki nie znamy czasu serwera
      if (score.length && this.sound.running()) onCleanup(this.sound.play(score, this.now));
    });
    effect(() => {
      if (this.tab() === 'chat') this.readUntil.set(this.messages().at(-1)?.createdAt ?? 0);
    });
    effect(() => {
      if (this.phase() === 'countdown' || this.phase() === 'spinning') this.tab.set('wheel');
    });
    effect(() => {
      const me = this.me();
      if (me && mustVote(this.poll(), me.id)) this.ballotDue.emit(this.poll());
    });
  }

  ngOnInit(): void {
    const connection = new RoomConnection(this.initial(), this.api.poll);
    this.connection.set(connection);
    this.destroyed.onDestroy(() => connection.stop());
    this.destroyed.onDestroy(this.sound.enterRoom());
  }

  private readonly calls = {
    spin: this.api.spinPoll,
    close: this.api.closePoll,
    cancel: this.api.cancelPoll,
  };

  protected toggleReady(): void {
    this.connection()?.send({ type: 'ready', ready: !this.mine()?.ready });
  }

  protected say(body: string): void {
    const connection = this.connection();
    connection?.error.set('');
    connection?.send({ type: 'chat', body });
  }

  /** Zamyka pytanie o potwierdzenie i oddaje fokus nagłówkowi sekcji. */
  protected keepPoll(): void {
    this.confirming.set(null);
    focusLater('owner', this.injector);
  }

  protected async run(action: OwnerAction): Promise<void> {
    await this.change((id) => this.calls[action](id));
    this.keepPoll();
  }

  protected toggleEntries(): Promise<void> {
    return this.change((id) => this.api.setEntries(id, !this.poll().entriesOpen));
  }

  private async change(call: (id: string) => Promise<Poll>): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      const poll = await call(this.poll().id);
      // Pokój mógł już przysłać nowszy stan, np. start koła.
      const connection = this.connection();
      if (connection && !connection.poll().spin) connection.poll.set(poll);
    } catch (error) {
      this.error.set(messageOf(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(location.href);
      this.copied.set('Skopiowano link.');
    } catch {
      this.copied.set('Skopiuj adres z paska przeglądarki.');
    }
  }

  protected readonly asInput = (): PollInput => inputOf(draftOf(this.poll()));
}
