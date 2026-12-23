import { angleAt, ARCHES } from './geometry';
import { scoreOf } from './score';

describe('scoreOf', () => {
  const spin = {
    startAt: 100_000,
    durationMs: 8000,
    targetAngle: 40,
    winnerOptionId: 'a',
    slices: [],
  };
  const cues = scoreOf(spin);
  const clicks = cues.filter((c) => c.sound === 'click').map((c) => c.at);

  it('stuka co sekundę przed startem i dzwoni na start oraz wynik', () => {
    expect(cues.filter((c) => c.sound === 'knock').at(-1)?.at).toBe(99_000);
    const bells = cues.filter((c) => c.sound === 'bell').map((c) => c.at);
    expect(bells.slice(0, 2)).toEqual([100_000, 108_000]);
  });

  it('terkocze dokładnie wtedy, gdy kolumna arkady mija wskaźnik', () => {
    const arch = (2 * Math.PI) / ARCHES;
    for (const at of clicks) {
      const arches = angleAt(spin, at) / arch;
      expect(arches).toBeCloseTo(Math.round(arches), 6);
    }
  });

  it('zwalnia razem z kołem i nigdy nie brzęczy', () => {
    const gaps = clicks.slice(1).map((at, i) => at - clicks[i]);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(50);
    expect(gaps.at(-1)).toBeGreaterThan(300);
    expect(clicks.at(-1)).toBeLessThan(108_000);
  });
});
