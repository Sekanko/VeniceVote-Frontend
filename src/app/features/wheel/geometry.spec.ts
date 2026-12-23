import type { Poll, Slice, Spin } from '../../api/models';
import { angleAt, previewSlices } from './geometry';

/** Indeks wycinka pod wskaźnikiem (godzina 12) po obrocie koła o angle zgodnie z ruchem wskazówek. */
function sliceUnderPointer(slices: Slice[], angle: number): number {
  const turn = 2 * Math.PI;
  const position = (((-angle % turn) + turn) % turn) / turn;
  let end = 0;
  const index = slices.findIndex((s) => position < (end += s.weight));
  return index < 0 ? slices.length - 1 : index;
}

const user = (id: string) => ({ id, name: id });

function poll(special: number, ballots: string[][]): Poll {
  const basic = ['pizza', 'sushi', 'burger', 'kebab', 'zupa'];
  return {
    id: 'p',
    title: '',
    status: 'voting',
    owner: user('a'),
    createdAt: 0,
    eligibleCount: 3,
    public: false,
    entriesOpen: true,
    resultOnDiscord: false,
    voteRule: { counts: [1], all: false },
    options: [
      ...basic.map((id) => ({ id, label: id, kind: 'basic' as const })),
      ...(special ? [{ id: 'los', label: 'los', kind: 'special' as const, percent: special }] : []),
    ],
    participants: ballots.map((optionIds, i) => ({
      user: user(String(i)),
      hasVoted: true,
      optionIds,
    })),
  };
}

const shares = (slices: Slice[]) =>
  Object.fromEntries(slices.map((s) => [s.optionId, +(s.weight * 100).toFixed(2)]));

describe('udziały', () => {
  const ballots = [['pizza'], ['sushi', 'burger', 'kebab']];

  it('dzieli koło po równo między osoby', () => {
    expect(shares(previewSlices(poll(0, ballots)))).toEqual({
      pizza: 50,
      sushi: 16.67,
      burger: 16.67,
      kebab: 16.67,
    });
  });

  it('zostawia opcjom specjalnym ich udział', () => {
    expect(shares(previewSlices(poll(10, ballots)))).toEqual({
      pizza: 45,
      sushi: 15,
      burger: 15,
      kebab: 15,
      los: 10,
    });
  });

  it('bez głosów nie ma koła', () => {
    expect(previewSlices(poll(10, []))).toEqual([]);
  });
});

describe('obrót', () => {
  const slices = [0.5, 0.3, 0.2].map((weight, i) => ({
    optionId: String(i),
    label: '',
    kind: 'basic' as const,
    weight,
  }));
  // Jak w backendzie: środek wycinka 1 leży na 0,65 obwodu, więc koło staje na 8 - 0,65 obrotu.
  const spin: Spin = {
    slices,
    winnerOptionId: '1',
    targetAngle: 2 * Math.PI * (8 - 0.65),
    startAt: 1000,
    durationMs: 9000,
  };

  it('zaczyna w zerze, kończy na zwycięzcy i nigdy się nie cofa', () => {
    expect(angleAt(spin, 0)).toBe(0);
    expect(angleAt(spin, 10_000)).toBeCloseTo(spin.targetAngle);
    expect(angleAt(spin, 99_000)).toBeCloseTo(spin.targetAngle);
    expect(sliceUnderPointer(slices, angleAt(spin, 10_000))).toBe(1);
    let last = -1;
    for (let t = 1000; t < 10_000; t += 50) {
      expect(angleAt(spin, t)).toBeGreaterThan(last);
      last = angleAt(spin, t);
    }
  });

  it('czyta koło od godziny 12 zgodnie z ruchem wskazówek', () => {
    expect(sliceUnderPointer(slices, 0)).toBe(0);
    expect(sliceUnderPointer(slices, 0.1 * 2 * Math.PI)).toBe(2);
    expect(sliceUnderPointer(slices, 0.6 * 2 * Math.PI)).toBe(0);
  });
});
