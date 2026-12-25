import { describe, it, expect } from 'vitest';
import { findRepeaters, describeFlag, failedSubjectsText, type ResultRow } from './repeatFlags';

const SUBJECTS = ['Maths', 'English', 'Biology', 'Chemistry', 'Physics', 'Geography', 'Civics'];
const TESTS: Array<[string, string]> = ['Term 1', 'Term 2', 'Term 3'].flatMap(t => ['week4', 'week8', 'endOfTerm'].map(e => [t, e] as [string, string]));

/** Every test of the year in each subject, at the given percentage. */
function year(studentId: string, pct: Record<string, number>): ResultRow[] {
  return Object.entries(pct).flatMap(([subj, p]) =>
    TESTS.map(([term, examType]) => ({ studentId, subjectId: subj.toLowerCase(), subjectName: subj, term, examType, marks: p, totalMarks: 100, percentage: p })));
}

describe('findRepeaters', () => {
  it('flags a learner who failed six subjects (more than five)', () => {
    const f = findRepeaters(year('a', { Maths: 20, English: 30, Biology: 35, Chemistry: 25, Physics: 39, Geography: 38, Civics: 55 })).get('a')!;
    expect(f.shouldRepeat).toBe(true);
    expect(describeFlag(f)).toBe('Failed 6 of 7 subjects');
    expect(failedSubjectsText(f)).toBe('Maths 20%, Chemistry 25%, English 30%, Biology 35%, Geography 38%, Physics 39%');
  });

  it('five failed subjects is not enough', () => {
    const f = findRepeaters(year('a', { Maths: 20, English: 30, Biology: 35, Chemistry: 25, Physics: 39, Geography: 40 })).get('a')!;
    expect(f.failed).toHaveLength(5);
    expect(f.shouldRepeat).toBe(false);
  });

  it('a subject is judged on its year average, not on single tests', () => {
    // Maths: 30 in Term 1, 50 in Term 2 and 3 → average 43 → passed.
    const rows = year('a', { English: 10, Biology: 10, Chemistry: 10, Physics: 10, Civics: 10, Geography: 10 })
      .concat(TESTS.map(([term, examType]) => ({ studentId: 'a', subjectId: 'maths', subjectName: 'Maths', term, examType, marks: term === 'Term 1' ? 30 : 50, totalMarks: 100 })));
    const f = findRepeaters(rows).get('a')!;
    expect(f.failed.map(s => s.subjectName)).not.toContain('Maths');
    expect(f.shouldRepeat).toBe(true);
  });

  it('ignores absent and not-conducted marks; works out percentages from marks', () => {
    const rows: ResultRow[] = [
      { studentId: 'a', subjectId: 'm', subjectName: 'Maths', term: 'Term 1', examType: 'week4', marks: -1, totalMarks: 50 },
      { studentId: 'a', subjectId: 'm', subjectName: 'Maths', term: 'Term 1', examType: 'week8', marks: -2, totalMarks: 50 },
      { studentId: 'a', subjectId: 'm', subjectName: 'Maths', term: 'Term 2', examType: 'endOfTerm', marks: 10, totalMarks: 50 },
      { studentId: 'b', subjectId: 'm', subjectName: 'Maths', term: 'Term 1', examType: 'week4', marks: -1 },
    ];
    const all = findRepeaters(rows);
    expect(all.get('a')!.failed).toEqual([{ subjectId: 'm', subjectName: 'Maths', average: 20, tests: 1 }]);
    expect(all.has('b')).toBe(false); // nothing written
  });

  it('skips rows that are not Week 4, Week 8 or End of Term of Terms 1–3', () => {
    const rows = year('a', { Maths: 10, English: 10, Biology: 10, Chemistry: 10, Physics: 10 }).map(r => ({ ...r, examType: 'mock' }));
    expect(findRepeaters(rows).size).toBe(0);
  });
});
