import type { Template } from '../../api/models';
import { describeRule, plural, type PollDraft } from '../../shared/poll';

/** Nazwa szablonu staje się pytaniem ankiety. W edycji szablonu jest po prostu jego nazwą. */
export function draftOfTemplate(template: Template): PollDraft {
  const users = new Map(template.participants.map((u) => [u.id, u]));
  return {
    ...template.config,
    title: template.name,
    participants: template.config.participants.flatMap(({ userId, voteRule }) => {
      const user = users.get(userId);
      return user ? [{ user, voteRule }] : [];
    }),
  };
}

/** Np. „Pizza, Sushi, Dieta (10%)”. */
export const optionsOf = (t: Template): string =>
  t.config.options.map((o) => (o.percent ? `${o.label} (${o.percent}%)` : o.label)).join(', ');

/** Np. „Głosy: 1 albo 3. 4 osoby. Publiczne.” */
export const rulesOf = (t: Template): string =>
  `Głosy: ${describeRule(t.config.voteRule)}. ` +
  `${plural(t.participants.length, 'osoba', 'osoby', 'osób')}. ` +
  (t.config.public ? 'Publiczne.' : 'Prywatne.') +
  (t.config.discord ? ' Wynik na Discordzie.' : '');
