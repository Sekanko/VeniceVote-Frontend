import type { Discord, DiscordTarget, Slice } from '../api/models';
import { formatShare } from './poll';

/** Dane, które zastępują pola w nawiasach klamrowych. Tak samo robi to serwer (internal/discord/message.go). */
export type MessageValues = Record<(typeof FIELDS)[number]['name'], string>;

export const FIELDS = [
  { name: 'pytanie', hint: 'treść pytania' },
  { name: 'wynik', hint: 'opcja, która wygrała' },
  { name: 'udział', hint: 'jej udział w kole' },
  { name: 'frekwencja', hint: 'ile osób zagłosowało' },
  { name: 'koło', hint: 'wszystkie opcje z udziałami' },
  { name: 'link', hint: 'adres tej ankiety' },
] as const;

export const MAX_MESSAGE = 1000;

/** Fragmenty podglądu; pogrubienie to jedyne formatowanie, które pokazujemy. */
export function preview(message: string, values: MessageValues): { text: string; bold: boolean }[] {
  return message
    .trim()
    .split(/\*\*(.+?)\*\*/s)
    .map((text, i) => ({
      text: text.replace(/\{([^{}]+)\}/g, (field, name) => values[name as 'link'] ?? field),
      bold: i % 2 === 1,
    }))
    .filter((part) => part.text);
}

export const describeWheel = (slices: Slice[]): string =>
  [...slices]
    .sort((a, b) => b.weight - a.weight)
    .map((s) => `${s.label} ${formatShare(s.weight)}`)
    .join(', ');

export const canSendTo = (discord: Discord, target: DiscordTarget): boolean =>
  discord.servers.some(
    (s) => s.id === target.guildId && s.channels.some((c) => c.id === target.channelId),
  );

/** Punkt wyjścia: domyślny kanał, a bez niego trzeba wybrać samemu. */
export function defaultTarget(discord: Discord): DiscordTarget {
  const server = discord.servers.find((s) => s.channelId);
  return { guildId: server?.id ?? '', channelId: server?.channelId ?? '', auto: true, message: '' };
}
