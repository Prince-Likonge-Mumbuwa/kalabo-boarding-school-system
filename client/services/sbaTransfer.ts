// @/services/sbaTransfer.ts
// SBA continuity for learners who change schools.
//
//   • Transfer IN  — a learner arrives with SBA marks from their previous
//     school. The form teacher (or admin) types those task marks in once;
//     they are written into the learner's normal SBA records (sba_results),
//     so SBA Entry, the score sheets and the overview all count them.
//   • Transfer OUT — a learner leaves. Their SBA record (every subject,
//     every form, every task) is printed for them to take to the new school.
//
// This file holds only PURE helpers (no reads or writes), so they can be
// tested on their own. The Firestore work is in sbaService.saveTransferInSba
// and the PDF is generateSbaTransferRecord in services/pdf/sbaPDF.ts.

import type { SbaConfig, SbaForm, SbaResult } from '@/types/sba';
import {
  computeFormTotalFromTasks,
  computeSbaTotals,
  defaultPerTaskMarks,
  formTotalToMarkValue,
} from './sbaService';

export const SBA_FORM_LIST: SbaForm[] = ['form1', 'form2', 'form3'];

export const formNumber = (f: SbaForm): number => Number(f.slice(4));
export const formLabel = (f: SbaForm): string => `Form ${formNumber(f)}`;

/**
 * Forms a learner can bring marks for: every SBA form up to and including
 * the form they are in now (a Form 2 learner arriving in Term 2 may already
 * have some Form 2 tasks). Form 4 learners bring all three.
 */
export function formsUpTo(level: number): SbaForm[] {
  const top = Math.max(1, Math.min(3, Math.floor(level) || 1));
  return SBA_FORM_LIST.filter(f => formNumber(f) <= top);
}

/** Year the learner sits Form 4 (same rule as SBA Entry). */
export function examYearFor(level: number, year = new Date().getFullYear()): number {
  return year + (4 - level);
}

/** Per-task full marks for one form of a subject. */
export function taskMaxes(config: SbaConfig, form: SbaForm): number[] {
  return defaultPerTaskMarks(config.marksPerForm[form] ?? 100, config.tasksPerForm[form] ?? 0);
}

/**
 * What a typed cell means:  '' → not given (null), 'x'/'abs' → absent (-1),
 * 'nc'/'n/c' → not conducted (-2), a number → that mark. Anything else → NaN.
 */
export function parseCarriedCell(raw: string): number | null {
  const v = raw.trim().toLowerCase();
  if (v === '') return null;
  if (v === 'x' || v === 'abs') return -1;
  if (v === 'nc' || v === 'n/c') return -2;
  return /^\d+(\.\d+)?$/.test(v) ? Number(v) : NaN;
}

/** The reverse of parseCarriedCell, for filling the inputs again. */
export function carriedCellText(v: number | null | undefined): string {
  if (v === null || v === undefined) return '';
  if (v === -1) return 'x';
  if (v === -2) return 'nc';
  return String(v);
}

/**
 * Problems with one subject's carried marks (empty list = fine).
 * `level` is the learner's current form.
 */
export function validateCarried(
  carried: Partial<Record<SbaForm, Array<number | null>>>,
  config: SbaConfig,
  level: number
): string[] {
  const problems: string[] = [];
  const allowed = formsUpTo(level);
  for (const form of SBA_FORM_LIST) {
    const tasks = carried[form];
    if (!tasks || tasks.every(t => t === null)) continue;
    if (!config.sbaForms.includes(form)) {
      problems.push(`${config.subjectName} has no SBA in ${formLabel(form)}.`);
      continue;
    }
    if (!allowed.includes(form)) {
      problems.push(`${config.subjectName}: ${formLabel(form)} is above the learner's form.`);
      continue;
    }
    const maxes = taskMaxes(config, form);
    if (tasks.length > maxes.length) {
      problems.push(`${config.subjectName} ${formLabel(form)}: only ${maxes.length} tasks.`);
      continue;
    }
    tasks.forEach((t, i) => {
      if (t === null || t === -1 || t === -2) return;
      if (!Number.isFinite(t) || t < 0) {
        problems.push(`${config.subjectName} ${formLabel(form)} task ${i + 1}: not a mark.`);
      } else if (t > maxes[i] + 1e-9) {
        problems.push(`${config.subjectName} ${formLabel(form)} task ${i + 1}: ${t} is above ${maxes[i]}.`);
      }
    });
  }
  return problems;
}

/**
 * Put carried task marks under this school's marks. This school's own marks
 * always win; a carried mark only fills a task this school has not marked.
 * Returns the merged tasks and, per task, whether the mark is a carried one.
 */
export function mergeTasks(
  school: Array<number | null> | undefined,
  carried: Array<number | null> | undefined,
  count: number
): { tasks: Array<number | null>; fromCarried: boolean[] } {
  const n = Math.max(count, school?.length ?? 0, carried?.length ?? 0);
  const tasks: Array<number | null> = [];
  const fromCarried: boolean[] = [];
  for (let i = 0; i < n; i++) {
    const own = school?.[i];
    const cm = carried?.[i];
    if (own !== null && own !== undefined) {
      tasks.push(own);
      fromCarried.push(false);
    } else if (cm !== null && cm !== undefined) {
      tasks.push(cm);
      fromCarried.push(true);
    } else {
      tasks.push(null);
      fromCarried.push(false);
    }
  }
  // Drop trailing empties beyond the configured count
  while (tasks.length > count && tasks[tasks.length - 1] === null) {
    tasks.pop();
    fromCarried.pop();
  }
  return { tasks, fromCarried };
}

/** True when task i of `form` in this record is a mark from the previous school. */
export function isCarriedTask(r: Pick<SbaResult, 'transferIn'> & Partial<SbaResult>, form: SbaForm, i: number): boolean {
  const c = r.transferIn?.carried?.[form]?.[i];
  if (c === null || c === undefined) return false;
  const tasks = (r[`${form}Tasks` as 'form1Tasks'] ?? []) as Array<number | null>;
  return tasks[i] === c;
}

/** Form marks, totals and level for a record after merging (pure). */
export function recomputeRecord(
  tasksByForm: Record<SbaForm, Array<number | null>>,
  config: SbaConfig
) {
  const marks = {} as Record<SbaForm, number | null>;
  for (const f of SBA_FORM_LIST) {
    const t = tasksByForm[f];
    marks[f] = t.length ? formTotalToMarkValue(computeFormTotalFromTasks(t, taskMaxes(config, f))) : null;
  }
  const totals = computeSbaTotals(
    { form1Mark: marks.form1, form2Mark: marks.form2, form3Mark: marks.form3 },
    config
  );
  return { marks, totals };
}

// ==================== TRANSFER RECORD (rows for the PDF / preview) ====================

export interface TransferRecordForm {
  form: SbaForm;
  /** "64/100", "40/100*" when some tasks are missing, "ABS", "N/C" or "—". */
  total: string;
  /** "12, 15, x, 9" — one entry per task, '·' for a task not marked. */
  tasks: string;
  /** Some marks in this form came from the previous school. */
  carried: boolean;
  /** This subject has no SBA in this form. */
  notUsed: boolean;
}

export interface TransferRecordRow {
  subjectName: string;
  subjectCode: string;
  forms: TransferRecordForm[];
  percentage: number;          // -1 when not complete
  weighted: number;            // -1 when not complete
  weightPercent: number;
  level: number;               // -1 when not complete
  fromSchool?: string;
}

const cellText = (v: number | null) =>
  v === null || v === undefined ? '·' : v === -1 ? 'x' : v === -2 ? 'nc' : String(v);

/**
 * One row per subject for a learner's SBA record. `configs` is used to know
 * which forms a subject has SBA in and the task full marks.
 */
export function buildTransferRecordRows(
  results: SbaResult[],
  configs: SbaConfig[]
): TransferRecordRow[] {
  const byCode = new Map(configs.map(c => [c.subjectCode, c]));
  return results
    .map(r => {
      const cfg = byCode.get(r.subjectCode);
      const forms: TransferRecordForm[] = SBA_FORM_LIST.map(form => {
        const notUsed = cfg ? !cfg.sbaForms.includes(form) : false;
        const tasks = ((r[`${form}Tasks` as 'form1Tasks'] ?? []) as Array<number | null>);
        const maxes = cfg ? taskMaxes(cfg, form) : [];
        const res = computeFormTotalFromTasks(tasks, maxes);
        const stored = r[`${form}Mark` as 'form1Mark'];
        let total = '—';
        if (res.status === 'complete') total = `${round(res.total)}/${round(res.max)}`;
        else if (res.status === 'partial') total = `${round(res.total)}/${round(res.max)}*`;
        else if (res.status === 'absent') total = 'ABS';
        else if (res.status === 'not_conducted') total = 'N/C';
        else if (stored !== null && stored !== undefined) {
          total = stored === -1 ? 'ABS' : stored === -2 ? 'N/C' : String(stored);
        }
        const carried = tasks.some((_, i) => isCarriedTask(r, form, i));
        return {
          form,
          total,
          tasks: tasks.length ? tasks.map(cellText).join(', ') : '',
          carried,
          notUsed,
        };
      });
      return {
        subjectName: r.subjectName,
        subjectCode: r.subjectCode,
        forms,
        percentage: r.sbaRawPercentage ?? -1,
        weighted: r.weightedSbaScore ?? -1,
        weightPercent: r.sbaWeightPercent ?? cfg?.sbaWeightPercent ?? 0,
        level: r.sbaOnlyCompetencyLevel ?? -1,
        fromSchool: r.transferIn?.fromSchool,
      };
    })
    .sort((a, b) => a.subjectName.localeCompare(b.subjectName));
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
