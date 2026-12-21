// @/services/repeatFlags.ts — which learners should repeat the year.
//
// Rule (agreed with the school, Dec 2026): a learner is flagged when they
// FAILED EVERY TEST of the year — every Week 4, Week 8 and End of Term test
// in Terms 1, 2 and 3. A test counts as failed when every subject the learner
// wrote in it is below 40% (grade 9, the school's only fail grade). One
// subject at 40% or more means that test is not failed.
//
// Marks that are absent (-1) or "not conducted" (-2) are ignored: a test the
// learner wrote nothing in neither passes nor fails. So the flag says how
// many tests the learner actually wrote, e.g. "failed 9 of 9 tests".
//
// The flag only suggests. Year Transition pre-selects Repeat for flagged
// learners and the admin decides (pages/admin/YearTransition.tsx).
//
// This file has no Firebase in it so it can be tested on its own
// (repeatFlags.spec.ts). repeatFlagsLoader.ts reads the year's results.

export const PASS_MARK = 40;
export const EXAM_TYPES = ['week4', 'week8', 'endOfTerm'] as const;
export const TERMS = ['Term 1', 'Term 2', 'Term 3'] as const;

/** The parts of a results document this check needs. */
export interface ResultRow {
  studentId: string;          // learner document id
  term: string;               // 'Term 1' …
  examType: string;           // 'week4' | 'week8' | 'endOfTerm'
  marks: number;              // -1 absent, -2 not conducted
  totalMarks?: number;
  percentage?: number | null;
}

export interface RepeatFlag {
  learnerId: string;
  /** Tests (term × Week 4 / Week 8 / End of Term) the learner wrote at least one subject in. */
  testsWritten: number;
  /** Of those, tests where every subject was below 40%. */
  testsFailed: number;
  /** Tests of the year with no marks at all for this learner. */
  testsMissing: number;
  /** Highest percentage the learner got in any subject of any test (shows how far from passing). */
  best: number | null;
  /** True when the learner failed every test they wrote (and wrote at least one). */
  shouldRepeat: boolean;
}

const TOTAL_TESTS = TERMS.length * EXAM_TYPES.length; // 9

/** A row's percentage, or null when absent / not conducted / unusable. */
export function percentOf(r: ResultRow): number | null {
  if (typeof r.marks !== 'number' || r.marks < 0) return null;
  if (typeof r.percentage === 'number' && Number.isFinite(r.percentage)) return r.percentage;
  if (r.totalMarks && r.totalMarks > 0) return Math.round((r.marks / r.totalMarks) * 100);
  return null;
}

/** Works out, per learner, how many tests they wrote and failed in one year's results. */
export function findRepeaters(rows: ResultRow[]): Map<string, RepeatFlag> {
  // learner → test ("Term 1|week4") → percentages written
  const byLearner = new Map<string, Map<string, number[]>>();
  for (const r of rows) {
    if (!r.studentId || !(TERMS as readonly string[]).includes(r.term) || !(EXAM_TYPES as readonly string[]).includes(r.examType)) continue;
    const p = percentOf(r);
    const tests = byLearner.get(r.studentId) ?? new Map<string, number[]>();
    const key = `${r.term}|${r.examType}`;
    const list = tests.get(key) ?? [];
    if (p !== null) list.push(p);
    tests.set(key, list);
    byLearner.set(r.studentId, tests);
  }

  const out = new Map<string, RepeatFlag>();
  for (const [learnerId, tests] of byLearner) {
    let written = 0, failed = 0, best: number | null = null;
    for (const marks of tests.values()) {
      if (marks.length === 0) continue; // absent / not conducted in every subject
      written++;
      const top = Math.max(...marks);
      best = best === null ? top : Math.max(best, top);
      if (top < PASS_MARK) failed++;
    }
    out.set(learnerId, {
      learnerId,
      testsWritten: written,
      testsFailed: failed,
      testsMissing: TOTAL_TESTS - written,
      best,
      shouldRepeat: written > 0 && failed === written,
    });
  }
  return out;
}

/** "Failed 9 of 9 tests" / "Failed 6 of 6 tests written (3 not written)". */
export function describeFlag(f: RepeatFlag): string {
  const base = `Failed ${f.testsFailed} of ${f.testsWritten} test${f.testsWritten === 1 ? '' : 's'}`;
  const missing = f.testsMissing > 0 ? ` (${f.testsMissing} not written)` : '';
  const best = f.best !== null ? ` · best mark ${f.best}%` : '';
  return base + missing + best;
}
