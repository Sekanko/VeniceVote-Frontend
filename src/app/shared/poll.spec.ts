import { allowedCounts, describeRule, plural } from './poll';

describe('zasady głosowania', () => {
  it('opisuje nietypowe zestawy', () => {
    expect(describeRule({ counts: [3, 1], all: true })).toBe('1, 3 albo wszystkie naraz');
    expect(describeRule({ counts: [2], all: false })).toBe('2');
    expect(describeRule({ counts: [], all: true })).toBe('wszystkie naraz');
  });

  it('zamienia „wszystkie” na liczbę i nie powtarza jej', () => {
    expect(allowedCounts({ counts: [1, 3], all: true }, 5)).toEqual([1, 3, 5]);
    expect(allowedCounts({ counts: [1, 3], all: true }, 3)).toEqual([1, 3]);
  });

  it('odmienia liczebniki', () => {
    const votes = (n: number) => plural(n, 'głos', 'głosy', 'głosów');
    expect([1, 2, 5, 12, 21, 22, 112].map(votes)).toEqual([
      '1 głos',
      '2 głosy',
      '5 głosów',
      '12 głosów',
      '21 głosów',
      '22 głosy',
      '112 głosów',
    ]);
  });
});
