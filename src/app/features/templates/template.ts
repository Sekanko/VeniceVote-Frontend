import type { Template } from '../../api/models';
import type { PollDraft } from '../../shared/poll';

export function draftOfTemplate(template: Template): PollDraft {
  const users = new Map(template.participants.map((u) => [u.id, u]));
  return {
    ...template.config,
    participants: template.config.participants.flatMap(({ userId, voteRule }) => {
      const user = users.get(userId);
      return user ? [{ user, voteRule }] : [];
    }),
  };
}
