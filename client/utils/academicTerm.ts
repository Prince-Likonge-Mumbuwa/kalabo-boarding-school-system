// @/utils/academicTerm.ts

/**
 * Academic Calendar Utility
 * ─────────────────────────────────────────────────────────────────────────────
 * Works out which term the school is in, the term's dates, the week of the
 * term, and whether schools are open or closed for the holiday.
 *
 * WHERE THE DATES COME FROM
 *   1. The SCHOOL CALENDAR an admin sets in Settings → School calendar
 *      (opening and closing date of each term, per year). It is stored in
 *      Firestore system/school_calendar (services/schoolCalendarService.ts)
 *      and handed to this file with setSchoolCalendar() when the app starts.
 *   2. If a term has no dates set, the old fixed months are used:
 *        • Term 1: January 1   – April 30
 *        • Term 2: May 1       – August 31
 *        • Term 3: September 1 – January 31 (next year)
 *
 * WHICH TERM IS "CURRENT"
 *   The latest term that has OPENED on or before today. After a term closes
 *   it stays the current term (results, report cards and SMS still belong to
 *   it) until the next term opens — the system just knows schools are closed.
 *   Example: Term 3 2026 closes Fri 4 Dec 2026 and Term 1 2027 opens
 *   Mon 12 Jan 2027. On 14 Dec 2026 the current term is still Term 3 2026,
 *   with schools closed; on 12 Jan 2027 it becomes Term 1 2027, week 1.
 *
 * The "academic year" of a term is the year it belongs to (Term 3 2025 is
 * part of 2025 even if it ends in January 2026).
 *
 * This file has no Firebase in it, so it can be tested on its own
 * (academicTerm.spec.ts).
 */

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type TermName = 'Term 1' | 'Term 2' | 'Term 3';

export const TERM_NAMES: TermName[] = ['Term 1', 'Term 2', 'Term 3'];

export interface AcademicTermInfo {
  /** Term name, e.g. "Term 2" */
  term: TermName;
  /** Academic year this term belongs to */
  year: number;
  /** Opening day of the term (start of the day) */
  startDate: Date;
  /** Closing day of the term (end of the day) */
  endDate: Date;
  /** Full display label, e.g. "Term 2 2025" */
  label: string;
  /** Short display label, e.g. "T2 2025" */
  shortLabel: string;
  /** Whether this is the currently active term */
  isCurrent: boolean;
  /** True when an admin set this term's dates in the school calendar; false = default months. */
  datesSet: boolean;
}

/** One term's dates as the admin enters them: 'YYYY-MM-DD'. */
export interface TermDates {
  start: string;
  end: string;
}

/** The school calendar: year → term → dates. Only terms the admin has set are present. */
export type SchoolCalendar = Record<string, Partial<Record<TermName, TermDates>>>;

/** Where today falls, for dashboards. */
export interface SchoolStatus {
  /** The current term (the latest one that has opened). */
  term: AcademicTermInfo;
  /** 'open' = schools in session; 'closed' = the term has closed, holiday until the next one opens. */
  state: 'open' | 'closed';
  /** Week of the term (1, 2, …); stays at the last week once the term has closed. */
  week: number;
  totalWeeks: number;
  /** Days until the closing date (0 when closed). */
  daysToClose: number;
  /** The next term, with its opening date. */
  next: AcademicTermInfo;
  /** Days until the next term opens (only meaningful when closed). */
  daysToOpen: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// The school calendar (set by the admin, loaded at start-up)
// ─────────────────────────────────────────────────────────────────────────────

let calendar: SchoolCalendar = {};
let calendarVersion = 0;
const listeners = new Set<() => void>();

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

/** 'YYYY-MM-DD' → local Date at the start of that day, or null if not a real date. */
export function parseYmd(s: string | null | undefined): Date | null {
  const m = typeof s === 'string' ? YMD.exec(s.trim()) : null;
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]) - 1, d = Number(m[3]);
  const date = new Date(y, mo, d, 0, 0, 0, 0);
  return date.getFullYear() === y && date.getMonth() === mo && date.getDate() === d ? date : null;
}

/** Local Date → 'YYYY-MM-DD'. */
export function toYmd(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Keeps only complete, sensible entries (both dates real, closing on/after opening). */
export function cleanCalendar(input: unknown): SchoolCalendar {
  const out: SchoolCalendar = {};
  if (!input || typeof input !== 'object') return out;
  for (const [year, terms] of Object.entries(input as Record<string, unknown>)) {
    if (!/^\d{4}$/.test(year) || !terms || typeof terms !== 'object') continue;
    for (const name of TERM_NAMES) {
      const t = (terms as Record<string, any>)[name];
      const start = parseYmd(t?.start);
      const end = parseYmd(t?.end);
      if (!start || !end || end < start) continue;
      (out[year] ??= {})[name] = { start: toYmd(start), end: toYmd(end) };
    }
  }
  return out;
}

/**
 * Hands the admin's calendar to the whole app. Called at start-up from the
 * device's saved copy, then again when the latest copy arrives from Firestore.
 */
export function setSchoolCalendar(next: unknown): void {
  const clean = cleanCalendar(next);
  if (JSON.stringify(clean) === JSON.stringify(calendar)) return;
  calendar = clean;
  calendarVersion++;
  listeners.forEach(fn => fn());
}

/** The calendar in use now. */
export function getSchoolCalendar(): SchoolCalendar {
  return calendar;
}

/** For React (useSyncExternalStore): re-render when the calendar changes. */
export function subscribeSchoolCalendar(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Goes up by one every time the calendar changes. */
export function getSchoolCalendarVersion(): number {
  return calendarVersion;
}

// ─────────────────────────────────────────────────────────────────────────────
// Internal helpers
// ─────────────────────────────────────────────────────────────────────────────

const DAY = 86_400_000;

function startOfDay(year: number, month: number, day: number): Date {
  return new Date(year, month, day, 0, 0, 0, 0);
}

function endOfDay(year: number, month: number, day: number): Date {
  return new Date(year, month, day, 23, 59, 59, 999);
}

/** The old fixed months, used when the admin has not set a term's dates. */
function defaultDates(term: TermName, year: number): { start: Date; end: Date } {
  switch (term) {
    case 'Term 1': return { start: startOfDay(year, 0, 1), end: endOfDay(year, 3, 30) };       // Jan 1 – Apr 30
    case 'Term 2': return { start: startOfDay(year, 4, 1), end: endOfDay(year, 7, 31) };       // May 1 – Aug 31
    case 'Term 3': return { start: startOfDay(year, 8, 1), end: endOfDay(year + 1, 0, 31) };   // Sep 1 – Jan 31 next year
  }
}

/** A term's dates: the admin's if set, otherwise the defaults. */
function datesFor(term: TermName, year: number): { start: Date; end: Date; datesSet: boolean } {
  const set = calendar[String(year)]?.[term];
  const start = parseYmd(set?.start);
  const end = parseYmd(set?.end);
  if (start && end && end >= start) {
    return { start, end: endOfDay(end.getFullYear(), end.getMonth(), end.getDate()), datesSet: true };
  }
  return { ...defaultDates(term, year), datesSet: false };
}

function buildTermInfo(term: TermName, year: number, isCurrent = false): AcademicTermInfo {
  const { start, end, datesSet } = datesFor(term, year);
  return {
    term,
    year,
    startDate: start,
    endDate: end,
    label: formatTermLabel(term, year),
    shortLabel: `${term.replace('Term ', 'T')} ${year}`,
    isCurrent,
    datesSet,
  };
}

/**
 * Formats a term label, e.g. "Term 2 2025".
 */
export function formatTermLabel(term: string, year: number): string {
  return `${term} ${year}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Core functions
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns the current academic term: the latest term that has opened on or
 * before `date`. It stays current through the holiday after it closes.
 *
 * @param date Optional date override (defaults to `new Date()`)
 */
export function getCurrentAcademicTerm(date: Date = new Date()): AcademicTermInfo {
  const y = date.getFullYear();
  let best: AcademicTermInfo | null = null;
  for (let year = y - 1; year <= y + 1; year++) {
    for (const name of TERM_NAMES) {
      const t = buildTermInfo(name, year);
      if (t.startDate.getTime() > date.getTime()) continue;
      if (!best || t.startDate.getTime() > best.startDate.getTime()) best = t;
    }
  }
  // Cannot happen (Term 1 of last year always opened before today), but be safe.
  const current = best ?? buildTermInfo('Term 1', y);
  return { ...current, isCurrent: true };
}

/**
 * Returns the previous academic term (handles year rollover for Term 1 ↔ Term 3).
 */
export function getPreviousAcademicTerm(info: AcademicTermInfo): AcademicTermInfo {
  switch (info.term) {
    case 'Term 1': return buildTermInfo('Term 3', info.year - 1);
    case 'Term 2': return buildTermInfo('Term 1', info.year);
    case 'Term 3': return buildTermInfo('Term 2', info.year);
  }
}

/**
 * Returns the next academic term (handles year rollover for Term 3 ↔ Term 1).
 */
export function getNextAcademicTerm(info: AcademicTermInfo): AcademicTermInfo {
  switch (info.term) {
    case 'Term 1': return buildTermInfo('Term 2', info.year);
    case 'Term 2': return buildTermInfo('Term 3', info.year);
    case 'Term 3': return buildTermInfo('Term 1', info.year + 1);
  }
}

/**
 * Returns all three terms for a given academic year.
 * Useful for populating term-selector dropdowns.
 */
export function getAllTermsForYear(year: number): AcademicTermInfo[] {
  return TERM_NAMES.map(name => buildTermInfo(name, year));
}

/**
 * Returns all terms across a range of academic years (inclusive).
 * e.g. getAllTermsForRange(2024, 2026) → Term 1/2/3 for 2024, 2025, 2026
 */
export function getAllTermsForRange(fromYear: number, toYear: number): AcademicTermInfo[] {
  const result: AcademicTermInfo[] = [];
  for (let y = fromYear; y <= toYear; y++) result.push(...getAllTermsForYear(y));
  return result;
}

/**
 * Checks whether a given term/year pair is the currently active term.
 */
export function isCurrentTerm(term: string, year: number): boolean {
  const current = getCurrentAcademicTerm();
  return current.term === term && current.year === year;
}

/**
 * Finds a specific term by name and year.
 * Returns `null` if the term is not recognized.
 */
export function getTermByName(term: string, year: number): AcademicTermInfo | null {
  if (!TERM_NAMES.includes(term as TermName)) return null;
  return buildTermInfo(term as TermName, year);
}

/**
 * Week of the term for `date`: 1 in the opening week, counted in 7-day steps
 * from the opening day, never below 1 and never above the term's last week.
 */
export function getTermWeek(info: AcademicTermInfo, date: Date = new Date()): { week: number; totalWeeks: number } {
  const start = startOfDay(info.startDate.getFullYear(), info.startDate.getMonth(), info.startDate.getDate());
  const end = startOfDay(info.endDate.getFullYear(), info.endDate.getMonth(), info.endDate.getDate());
  const today = startOfDay(date.getFullYear(), date.getMonth(), date.getDate());
  const span = Math.round((end.getTime() - start.getTime()) / DAY);
  const totalWeeks = Math.max(1, Math.ceil((span + 1) / 7));
  const dayIndex = Math.round((today.getTime() - start.getTime()) / DAY);
  const week = Math.min(totalWeeks, Math.max(1, Math.floor(Math.max(0, dayIndex) / 7) + 1));
  return { week, totalWeeks };
}

/** Is `date` after the term's closing day? */
export function isTermClosed(info: AcademicTermInfo, date: Date = new Date()): boolean {
  return date.getTime() > info.endDate.getTime();
}

/**
 * Everything a dashboard needs about today: the current term, open or
 * closed, the week, and when the next term opens.
 */
export function getSchoolStatus(date: Date = new Date()): SchoolStatus {
  const term = getCurrentAcademicTerm(date);
  const next = getNextAcademicTerm(term);
  const closed = isTermClosed(term, date);
  const { week, totalWeeks } = getTermWeek(term, date);
  const today = startOfDay(date.getFullYear(), date.getMonth(), date.getDate());
  const closeDay = startOfDay(term.endDate.getFullYear(), term.endDate.getMonth(), term.endDate.getDate());
  return {
    term,
    state: closed ? 'closed' : 'open',
    week,
    totalWeeks,
    daysToClose: closed ? 0 : Math.max(0, Math.round((closeDay.getTime() - today.getTime()) / DAY)),
    next,
    daysToOpen: Math.max(0, Math.round((next.startDate.getTime() - today.getTime()) / DAY)),
  };
}

/**
 * Returns the number of days remaining in the current term.
 * Returns 0 if the current date is outside the term window (e.g. schools closed).
 */
export function getDaysRemainingInTerm(info: AcademicTermInfo = getCurrentAcademicTerm()): number {
  const now = new Date();
  if (now < info.startDate || now > info.endDate) return 0;
  return Math.ceil((info.endDate.getTime() - now.getTime()) / DAY);
}

/**
 * Returns the progress (0–100) through the current term based on today's date.
 * Useful for progress bars on dashboards.
 */
export function getTermProgressPercentage(info: AcademicTermInfo = getCurrentAcademicTerm()): number {
  const now = new Date();
  const total = info.endDate.getTime() - info.startDate.getTime();
  if (total <= 0) return 100;
  const pct = Math.round(((now.getTime() - info.startDate.getTime()) / total) * 100);
  return Math.max(0, Math.min(100, pct));
}

/**
 * Returns a friendly description of the current term,
 * e.g. "Term 2 2025 • Week 3 of 13" or "Term 3 2026 • Schools closed".
 */
export function getTermDescription(info: AcademicTermInfo = getCurrentAcademicTerm()): string {
  const now = new Date();
  if (isTermClosed(info, now)) return `${info.label} • Schools closed`;
  const { week, totalWeeks } = getTermWeek(info, now);
  return `${info.label} • Week ${week} of ${totalWeeks}`;
}

/**
 * Returns the academic year that a given calendar date falls into.
 * (Useful for grouping records even when they don't map cleanly to a term.)
 */
export function getAcademicYearForDate(date: Date = new Date()): number {
  return getCurrentAcademicTerm(date).year;
}

/**
 * Checks a year's term dates before saving. Returns plain-English problems
 * (empty list = fine). `prevTerm3End` / `nextTerm1Start` are the neighbouring
 * years' dates, if set, so terms never overlap across the new year.
 */
export function checkYearDates(
  year: number,
  terms: Partial<Record<TermName, Partial<TermDates>>>,
  neighbours: { prevTerm3End?: string; nextTerm1Start?: string } = {},
): string[] {
  const problems: string[] = [];
  const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  let lastEnd: Date | null = parseYmd(neighbours.prevTerm3End);
  let lastLabel = `Term 3 ${year - 1}`;
  for (const name of TERM_NAMES) {
    const t = terms[name];
    const hasStart = !!t?.start, hasEnd = !!t?.end;
    if (!hasStart && !hasEnd) continue;
    if (hasStart !== hasEnd) { problems.push(`${name}: enter both the opening and the closing date, or neither.`); continue; }
    const start = parseYmd(t!.start), end = parseYmd(t!.end);
    if (!start || !end) { problems.push(`${name}: a date is not valid.`); continue; }
    if (end < start) { problems.push(`${name}: the closing date is before the opening date.`); continue; }
    if (start.getFullYear() < year - 1 || end.getFullYear() > year + 1) problems.push(`${name}: the dates are far from ${year}. Check the year.`);
    if (lastEnd && start <= lastEnd) problems.push(`${name} opens on ${fmt(start)}, before ${lastLabel} closes (${fmt(lastEnd)}).`);
    lastEnd = end;
    lastLabel = `${name} ${year}`;
  }
  const nextStart = parseYmd(neighbours.nextTerm1Start);
  if (lastEnd && nextStart && nextStart <= lastEnd) problems.push(`Term 1 ${year + 1} opens (${fmt(nextStart)}) before ${lastLabel} closes (${fmt(lastEnd)}).`);
  return problems;
}
