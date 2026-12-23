import type { Participant, Poll, PollInput, PollOption, User, VoteRule } from '../api/models';

/** Treść ankiety w kreatorze: jak PollInput, ale z pełnymi danymi osób. */
export interface PollDraft extends Omit<PollInput, 'participants'> {
  participants: { user: User; voteRule?: VoteRule }[];
}

export function draftOf(poll: Poll): PollDraft {
  return {
    title: poll.title,
    options: poll.options.map(({ label, kind, percent }) => ({ label, kind, percent })),
    voteRule: poll.voteRule,
    public: poll.public,
    participants: poll.participants
      .filter((p) => !p.user.deleted) // bez konta nie da się ponownie przypisać
      .map(({ user, voteRule }) => ({ user, voteRule })),
    discord: poll.discord && {
      guildId: poll.discord.guildId,
      channelId: poll.discord.channelId,
      auto: poll.discord.auto,
      message: poll.discord.message,
    },
  };
}

export function inputOf(draft: PollDraft): PollInput {
  return {
    ...draft,
    participants: draft.participants.map(({ user, voteRule }) => ({ userId: user.id, voteRule })),
  };
}

export const basicOptions = (poll: Poll): PollOption[] =>
  poll.options.filter((o) => o.kind === 'basic');

export const participantOf = (poll: Poll, userId: string): Participant | undefined =>
  poll.participants.find((p) => p.user.id === userId);

export function mustVote(poll: Poll, userId: string): boolean {
  return poll.status === 'voting' && participantOf(poll, userId)?.hasVoted === false;
}

/** Dozwolone liczby głosów, rosnąco, z „wszystkie” zamienionym na liczbę. */
export function allowedCounts(rule: VoteRule, basic: number): number[] {
  const counts = rule.counts.filter((n) => n <= basic);
  if (rule.all) counts.push(basic);
  return [...new Set(counts)].sort((a, b) => a - b);
}

/** Np. „1, 3 albo wszystkie naraz”. */
export function describeRule(rule: VoteRule): string {
  const parts = [...rule.counts].sort((a, b) => a - b).map(String);
  if (rule.all) parts.push('wszystkie naraz');
  const last = parts.pop() ?? '';
  return parts.length ? `${parts.join(', ')} albo ${last}` : last;
}

export function formatShare(weight: number): string {
  return `${(weight * 100).toLocaleString('pl', { maximumFractionDigits: 1 })}%`;
}

/** Np. „66,7% (2 z 3 uprawnionych)”. Uprawnieni to także nieobecni i ci, którzy odrzucili zaproszenie. */
export function describeTurnout(voted: number, eligible: number): string {
  return `${formatShare(eligible ? voted / eligible : 0)} (${voted} z ${eligible} uprawnionych)`;
}

/** Polska odmiana: 1 głos, 2 głosy, 5 głosów, 22 głosy. */
export function plural(n: number, one: string, few: string, many: string): string {
  const units = n % 10;
  const teens = n % 100 >= 12 && n % 100 <= 14;
  const form = n === 1 ? one : units >= 2 && units <= 4 && !teens ? few : many;
  return `${n} ${form}`;
}

const dateFormat = new Intl.DateTimeFormat('pl', { dateStyle: 'medium', timeStyle: 'short' });
export const formatDate = (ms: number): string => dateFormat.format(ms);
