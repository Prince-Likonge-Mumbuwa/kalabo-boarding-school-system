// @/services/sbaScripts.ts — sample learner scripts of an SBA task.
//
// A teacher keeps the marked scripts of the learner with the highest mark, an
// average mark and the lowest mark of each SBA task, as evidence in the eFile
// (11 (v) Scripts Samples), the same as for an assessment. The scanning and
// storing is the eFile's (components/ai/ScanCapture.tsx); this file only
// decides the name an SBA task is filed under and which learners to suggest.
//
// Pure functions: tested in sbaScripts.spec.ts.

export interface SbaTaskRef {
  subjectName: string;
  className: string;
  /** "Form 3" */
  formLabel: string;
  /** 1-based, as the teacher sees it. */
  taskNumber: number;
  examYear: number;
}

/** The name the task's scripts are filed under in the eFile. Stable: the same task always gives the same name. */
export function sbaScriptTitle(t: SbaTaskRef): string {
  return `SBA ${t.subjectName} ${t.className} · ${t.formLabel} Task ${t.taskNumber} (${t.examYear})`;
}

/** True for a script filed under an SBA task (the eFile shows these beside the assessments). */
export const isSbaScriptTitle = (title: string | undefined): boolean => /^SBA .+ Task \d+ \(\d{4}\)$/.test(title ?? '');

export interface TaskMark {
  learner: string;
  /** The mark entered; null (or negative: absent / not conducted) when the learner has none. */
  mark: number | null;
}

export interface ScriptSuggestion { learner: string; mark: number; outOf: number }

/**
 * The learners whose scripts to keep, from the marks entered for the task:
 * the highest mark, the mark closest to the mean, and the lowest. Learners
 * who were absent or have no mark are left out. Same rule as the eFile uses
 * for assessments (efileSystemTables.scriptSuggestions).
 */
export function sbaScriptSuggestions(marks: TaskMark[], outOf: number): Partial<Record<'highest' | 'average' | 'lowest', ScriptSuggestion>> {
  const sat = marks
    .filter((m): m is { learner: string; mark: number } => m.mark !== null && m.mark >= 0 && m.learner.trim() !== '')
    .sort((a, b) => b.mark - a.mark || a.learner.localeCompare(b.learner));
  if (!sat.length) return {};
  const mean = sat.reduce((n, m) => n + m.mark, 0) / sat.length;
  const middle = sat.slice(1, -1).length ? sat.slice(1, -1) : sat;
  const average = middle.reduce((best, m) => (Math.abs(m.mark - mean) < Math.abs(best.mark - mean) ? m : best));
  const one = (m: { learner: string; mark: number }): ScriptSuggestion => ({ learner: m.learner, mark: m.mark, outOf });
  return { highest: one(sat[0]), average: one(average), lowest: one(sat[sat.length - 1]) };
}

/**
 * The SBA tasks that have scripts kept, as choices for the eFile's Scripts
 * Samples list (beside the assessments). `known` holds the keys of the
 * choices already listed (an assessment's id, or the title of a paper).
 */
export function sbaChoicesFromScans(
  scans: Array<{ title: string; assessmentId?: string; outOf?: number }>,
  known: Set<string>
): Array<{ title: string; outOf?: number }> {
  const titles = [...new Set(scans.filter(x => !x.assessmentId && isSbaScriptTitle(x.title)).map(x => x.title))];
  return titles
    .filter(t => !known.has(t))
    .map(t => ({ title: t, outOf: scans.find(x => x.title === t)?.outOf }));
}
