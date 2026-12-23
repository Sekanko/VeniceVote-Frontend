import type { Poll, Slice, Spin } from '../../api/models';

/** Podgląd koła przed losowaniem. Ten sam wzór co w backendzie; o wyniku decyduje tylko backend. */
export function previewSlices(poll: Poll): Slice[] {
  const ballots = poll.participants.flatMap((p) => (p.optionIds?.length ? [p.optionIds] : []));
  if (!ballots.length) return [];
  const pool = 100 - poll.options.reduce((sum, o) => sum + (o.percent ?? 0), 0);
  return poll.options.flatMap(({ id, label, kind, percent }) => {
    const votes = ballots.reduce((sum, ids) => sum + (ids.includes(id) ? 1 / ids.length : 0), 0);
    const weight = kind === 'special' ? percent! / 100 : (pool / 100 / ballots.length) * votes;
    return weight > 0 ? [{ optionId: id, label, kind, weight }] : [];
  });
}

export const endOf = (spin: Spin): number => spin.startAt + spin.durationMs;

/** Kąt koła w danej chwili czasu serwera. Zależy tylko od czasu, więc u wszystkich jest taki sam. */
export function angleAt(spin: Spin, serverNow: number): number {
  const progress = Math.min(1, Math.max(0, (serverNow - spin.startAt) / spin.durationMs));
  return spin.targetAngle * (1 - (1 - progress) ** 4);
}

/** Indeks wycinka pod wskaźnikiem (godzina 12) po obrocie koła o angle zgodnie z ruchem wskazówek. */
export function sliceUnderPointer(slices: Slice[], angle: number): number {
  const turn = 2 * Math.PI;
  const position = (((-angle % turn) + turn) % turn) / turn;
  let end = 0;
  const index = slices.findIndex((s) => position < (end += s.weight));
  return index < 0 ? slices.length - 1 : index;
}

export function formatShare(weight: number): string {
  return `${(weight * 100).toLocaleString('pl', { maximumFractionDigits: 1 })}%`;
}
