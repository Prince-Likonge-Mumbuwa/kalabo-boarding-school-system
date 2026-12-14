// @/services/schoolCalendarService.ts — the school calendar: the opening and
// closing date of each term, per year, set by an admin in Settings →
// School calendar. Every page works out "which term are we in, which week,
// are schools open" from it (utils/academicTerm.ts).
//
// Firestore: system/school_calendar
//   { years: { '2026': { term1: { start: '2026-01-13', end: '2026-04-10' },
//                        term2: { … }, term3: { … } },
//              '2027': { … } },
//     updatedBy, updatedByName, updatedAt }
//
// firestore.rules already lets any signed-in user read system/* and only an
// admin write it, so no rules change is needed.
//
// A copy is also kept in this browser (localStorage) so the right term shows
// straight away when the app opens, even before Firestore answers. Demo mode
// keeps its own copy, because the demo school has its own database.
import { doc, getDoc, serverTimestamp, setDoc } from '@/lib/auditedFirestore';
import { db } from '@/lib/firebase';
import { DEMO_MODE } from '@/lib/demoMode';
import { cleanCalendar, setSchoolCalendar, TERM_NAMES, type SchoolCalendar, type TermName } from '@/utils/academicTerm';

export const CALENDAR_DOC = ['system', 'school_calendar'] as const;
const CACHE_KEY = DEMO_MODE ? 'kalabo.schoolCalendar.demo' : 'kalabo.schoolCalendar';

// Stored field names (no spaces): term1, term2, term3.
const FIELD: Record<TermName, string> = { 'Term 1': 'term1', 'Term 2': 'term2', 'Term 3': 'term3' };

export interface SchoolCalendarDoc {
  calendar: SchoolCalendar;
  updatedByName?: string;
}

/** Firestore shape → the calendar the app uses. */
export function fromStored(years: unknown): SchoolCalendar {
  const raw: Record<string, Record<string, unknown>> = {};
  if (years && typeof years === 'object') {
    for (const [year, terms] of Object.entries(years as Record<string, any>)) {
      raw[year] = {};
      for (const name of TERM_NAMES) raw[year][name] = terms?.[FIELD[name]];
    }
  }
  return cleanCalendar(raw);
}

/** The calendar the app uses → Firestore shape. */
export function toStored(cal: SchoolCalendar): Record<string, Record<string, { start: string; end: string }>> {
  const out: Record<string, Record<string, { start: string; end: string }>> = {};
  for (const [year, terms] of Object.entries(cleanCalendar(cal))) {
    for (const name of TERM_NAMES) {
      const t = terms[name];
      if (t) (out[year] ??= {})[FIELD[name]] = { start: t.start, end: t.end };
    }
  }
  return out;
}

export async function getSchoolCalendarDoc(): Promise<SchoolCalendarDoc> {
  const snap = await getDoc(doc(db, ...CALENDAR_DOC));
  const data = snap.exists() ? (snap.data() as any) : null;
  return {
    calendar: fromStored(data?.years),
    updatedByName: typeof data?.updatedByName === 'string' ? data.updatedByName : undefined,
  };
}

export async function saveSchoolCalendar(cal: SchoolCalendar, by: { uid: string; name: string }): Promise<void> {
  await setDoc(doc(db, ...CALENDAR_DOC), {
    years: toStored(cal),
    updatedBy: by.uid,
    updatedByName: by.name,
    updatedAt: serverTimestamp(),
  });
  applySchoolCalendar(cal);
}

/** Puts a calendar to work in this browser now, and remembers it for next time. */
export function applySchoolCalendar(cal: SchoolCalendar): void {
  setSchoolCalendar(cal);
  try { window.localStorage.setItem(CACHE_KEY, JSON.stringify(cleanCalendar(cal))); } catch { /* private mode: fine */ }
}

/** Start-up: use the copy saved in this browser, if any. */
function applyCachedCalendar(): void {
  try {
    if (typeof window === 'undefined') return;
    const saved = window.localStorage.getItem(CACHE_KEY);
    if (saved) setSchoolCalendar(JSON.parse(saved));
  } catch { /* nothing saved or unreadable: the default months are used */ }
}

// Runs once, when App.tsx first imports this file (before any page draws).
applyCachedCalendar();
