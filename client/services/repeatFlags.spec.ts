// Tests for services/repeatFlags.ts: who should repeat the year.
import { describe, expect, it } from 'vitest';
import { describeFlag, findRepeaters, type ResultRow } from './repeatFlags';

const TESTS: [string, string][] = ['Term 1', 'Term 2', 'Term 3'].flatMap(t => ['week4', 'week8', 'endOfTerm'].map(e => [t, e] as [string, string]));

/** One learner, the same percentage in every subject of every test. */
function everyTest(id: string, pcts: number[]): ResultRow[] {
  return TESTS.flatMap(([term, examType]) => pcts.map(p => ({ studentId: id, term, examType, marks: p, totalMarks: 100, percentage: p })));
}

describe('findRepeaters', () => {
  it('flags a learner below 40% in every subject of all nine tests', () => {
    const f = findRepeaters(everyTest('a', [12, 30, 39])).get('a')!;
    expect(f.shouldRepeat).toBe(true);
    expect([f.testsWritten, f.testsFailed, f.testsMissing, f.best]).toEqual([9, 9, 0, 39]);
    expect(describeFlag(f)).toBe('Failed 9 of 9 tests · best mark 39%');
  });

  it('one subject at 40% in one test is enough to not be flagged', () => {
    const rows = everyTest('b', [20, 25]);
    rows.push({ studentId: 'b', term: 'Term 2', examType: 'week8', marks: 40, totalMarks: 100, percentage: 40 });
    const f = findRepeaters(rows).get('b')!;
    expect(f.testsFailed).toBe(8);
    expect(f.shouldRepeat).toBe(false);
  });

  it('ignores absent and not-conducted marks; a test with no marks is "not written"', () => {
    const rows: ResultRow[] = [
      ...everyTest('c', [10]).filter(r => !(r.term === 'Term 3' && r.examType === 'endOfTerm')),
      { studentId: 'c', term: 'Term 3', examType: 'endOfTerm', marks: -1, totalMarks: 100, percentage: null },
      { studentId: 'c', term: 'Term 1', examType: 'week4', marks: -2, totalMarks: 100, percentage: null },
    ];
    const f = findRepeaters(rows).get('c')!;
    expect([f.testsWritten, f.testsFailed, f.testsMissing]).toEqual([8, 8, 1]);
    expect(f.shouldRepeat).toBe(true);
    expect(describeFlag(f)).toBe('Failed 8 of 8 tests (1 not written) · best mark 10%');
  });

  it('works out the percentage from marks when it is missing, and needs at least one test written', () => {
    const f = findRepeaters([{ studentId: 'd', term: 'Term 1', examType: 'week4', marks: 30, totalMarks: 50 }]).get('d')!;
    expect(f.best).toBe(60);
    expect(f.shouldRepeat).toBe(false);
    const g = findRepeaters([{ studentId: 'e', term: 'Term 1', examType: 'week4', marks: -1, totalMarks: 50 }]).get('e')!;
    expect(g.shouldRepeat).toBe(false); // wrote nothing at all: not flagged
  });

  it('skips rows that are not Week 4, Week 8 or End of Term of Terms 1–3', () => {
    const rows = everyTest('f', [10]);
    rows.push({ studentId: 'f', term: 'Term 2', examType: 'mock', marks: 90, totalMarks: 100, percentage: 90 });
    expect(findRepeaters(rows).get('f')!.shouldRepeat).toBe(true);
  });
});
