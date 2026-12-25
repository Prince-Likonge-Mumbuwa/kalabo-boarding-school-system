// @/services/repeatFlags.ts — which learners should repeat the year.
//
// Rule (agreed with the school, Dec 2026): a learner is flagged when they
// FAILED MORE THAN FIVE SUBJECTS in the year (6 or more).
//
// A subject is failed when the learner's average for the year in it is below
// 40% (grade 9, the school's fail grade). The average is taken over every
// Week 4, Week 8 and End of Term test of Terms 1, 2 and 3 the learner wrote
// in that subject. Marks that are absent (-1) or "not conducted" (-2) are
// ignored, so a test the learner missed neither helps nor hurts.
//
// The flag only suggests. Year Transition shows flagged names in red,
// pre-selects Repeat for them and the admin decides
// (pages/admin/YearTransition.tsx).
//
// This file has no Firebase in it so it can be tested on its own
// (repeatFlags.spec.ts). repeatFlagsLoader.ts reads the year's results.

export const PASS_MARK = 40;
/** Flag when the number of failed subjects is MORE than this. */
export const MAX_FAILED_SUBJECTS = 5;
export const EXAM_TYPES = ['week4', 'week8', 'endOfTerm'] as const;
export const TERMS = ['Term 1', 'Term 2', 'Term 3'] as const;

/** The parts of a results document this check needs. */
export interface ResultRow {
  studentId: string;          // learner document id
  subjectId: string;
  subjectName?: string;
  term: string;               // 'Term 1' …
  examType: string;           // 'week4' | 'week8' | 'endOfTerm'
  marks: number;              // -1 absent, -2 not conducted
  totalMarks?: number;
  percentage?: number | null;
}

export interface SubjectAverage {
  subjectId: string;
  subjectName: string;
  /** Year average in this subject, rounded. */
  average: number;
  /** How many tests the average is taken over. */
  tests: number;
}

export interface RepeatFlag {
  learnerId: string;
  /** Subjects with at least one mark this year. */
  subjectsWritten: number;
  /** Subjects with a year average below 40%, lowest first. */
  failed: SubjectAverage[];
  /** True when more than five subjects are failed. */
  shouldRepeat: boolean;
}

/** A row's percentage, or null when absent / not conducted / unusable. */
export function percentOf(r: ResultRow): number | null {
  if (typeof r.marks !== 'number' || r.marks < 0) return null;
  if (typeof r.percentage === 'number' && Number.isFinite(r.percentage)) return r.percentage;
  if (r.totalMarks && r.totalMarks > 0) return Math.round((r.marks / r.totalMarks) * 100);
  return null;
}

/** Works out, per learner, the subjects failed over one year's results. */
export function findRepeaters(rows: ResultRow[]): Map<string, RepeatFlag> {
  // learner → subject → { name, percentages }
  const byLearner = new Map<string, Map<string, { name: string; marks: number[] }>>();
  for (const r of rows) {
    if (!r.studentId || !r.subjectId) continue;
    if (!(TERMS as readonly string[]).includes(r.term) || !(EXAM_TYPES as readonly string[]).includes(r.examType)) continue;
    const p = percentOf(r);
    if (p === null) continue;
    const subjects = byLearner.get(r.studentId) ?? new Map();
    const s = subjects.get(r.subjectId) ?? { name: r.subjectName || r.subjectId, marks: [] };
    s.marks.push(p);
    subjects.set(r.subjectId, s);
    byLearner.set(r.studentId, subjects);
  }

  const out = new Map<string, RepeatFlag>();
  for (const [learnerId, subjects] of byLearner) {
    const failed: SubjectAverage[] = [];
    for (const [subjectId, s] of subjects) {
      const average = Math.round(s.marks.reduce((a, b) => a + b, 0) / s.marks.length);
      if (average < PASS_MARK) failed.push({ subjectId, subjectName: s.name, average, tests: s.marks.length });
    }
    failed.sort((a, b) => a.average - b.average || a.subjectName.localeCompare(b.subjectName));
    out.set(learnerId, {
      learnerId,
      subjectsWritten: subjects.size,
      failed,
      shouldRepeat: failed.length > MAX_FAILED_SUBJECTS,
    });
  }
  return out;
}

/** "Failed 6 of 9 subjects". */
export function describeFlag(f: RepeatFlag): string {
  return `Failed ${f.failed.length} of ${f.subjectsWritten} subject${f.subjectsWritten === 1 ? '' : 's'}`;
}

/** "Mathematics 22%, Biology 31%, …" — for a tooltip or details line. */
export function failedSubjectsText(f: RepeatFlag): string {
  return f.failed.map(s => `${s.subjectName} ${s.average}%`).join(', ');
}
