import { allowedCounts, describeRule, plural, describeTurnout } from './poll';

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

describe('frekwencja', () => {
  it('liczy oddane głosy wśród wszystkich uprawnionych', () => {
    expect(describeTurnout(2, 3)).toBe('66,7% (2 z 3 uprawnionych)');
    expect(describeTurnout(4, 4)).toBe('100% (4 z 4 uprawnionych)');
  });

  it('nie dzieli przez zero, gdy nikt nie jest zaproszony', () => {
    expect(describeTurnout(0, 0)).toBe('0% (0 z 0 uprawnionych)');
  });
});
