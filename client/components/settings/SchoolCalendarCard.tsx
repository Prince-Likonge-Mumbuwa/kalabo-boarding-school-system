// @/components/settings/SchoolCalendarCard.tsx — Settings (admins): the school
// calendar. For each year the admin enters when every term OPENS and CLOSES.
// The whole system then knows the current term, the week of the term, and
// when schools are closed for the holiday (utils/academicTerm.ts).
// Saved in Firestore system/school_calendar (services/schoolCalendarService.ts).
// A term left empty uses the Ministry of Education calendar built into
// utils/academicTerm.ts (MINISTRY_CALENDAR, 2026–2030); the admin can copy
// those dates in with one button and change any of them.
import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CalendarDays, Landmark, Loader2, Save, X } from '@/components/icons';
import { useAuth } from '@/hooks/useAuth';
import { useSchoolCalendarVersion } from '@/hooks/useAcademicTerm';
import { SCHOOL_CALENDAR_QUERY, useSchoolCalendarDoc } from '@/components/app/SchoolCalendarSync';
import { saveSchoolCalendar } from '@/services/schoolCalendarService';
import {
  checkYearDates,
  getMinistryTermDates,
  getSchoolStatus,
  getTermByName,
  isMinistryEstimate,
  parseYmd,
  TERM_NAMES,
  type SchoolCalendar,
  type TermDates,
  type TermName,
} from '@/utils/academicTerm';

const box = 'w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-blue-500';
const longDate = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** Every year in the draft that has something, checked against its neighbours. */
function allProblems(cal: SchoolCalendar): string[] {
  const out: string[] = [];
  for (const y of Object.keys(cal).map(Number).sort()) {
    const problems = checkYearDates(y, cal[String(y)] ?? {}, {
      prevTerm3End: cal[String(y - 1)]?.['Term 3']?.end,
      nextTerm1Start: cal[String(y + 1)]?.['Term 1']?.start,
    });
    out.push(...problems.map(p => `${y}: ${p}`));
  }
  return out;
}

/** Drops empty terms and empty years, so "cleared" really means "not set". */
function tidy(cal: SchoolCalendar): SchoolCalendar {
  const out: SchoolCalendar = {};
  for (const [y, terms] of Object.entries(cal)) {
    for (const name of TERM_NAMES) {
      const t = terms?.[name];
      if (t && (t.start || t.end)) (out[y] ??= {})[name] = { start: t.start ?? '', end: t.end ?? '' };
    }
  }
  return out;
}

function weeksBetween(t: Partial<TermDates> | undefined): number | null {
  const s = parseYmd(t?.start), e = parseYmd(t?.end);
  if (!s || !e || e < s) return null;
  return Math.ceil((Math.round((e.getTime() - s.getTime()) / 86_400_000) + 1) / 7);
}

const SOURCE_NOTE = { school: '', ministry: ' (Ministry calendar)', default: ' (default date, not set yet)' } as const;

/** What the system says about today, from the SAVED calendar. */
function TodayLine() {
  useSchoolCalendarVersion(); // re-draw after saving
  const s = getSchoolStatus(new Date());
  const opens = s.next.datesSet
    ? <>{s.next.label} opens <strong>{longDate(s.next.startDate)}</strong> ({s.daysToOpen} days).</>
    : <>{s.next.label} has no opening date yet — set it below.</>;
  return (
    <div className={`rounded-lg border px-3 py-2 text-sm ${s.state === 'closed' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-emerald-200 bg-emerald-50 text-emerald-900'}`}>
      {s.state === 'closed' ? (
        <>Today the system shows <strong>{s.term.label} — schools closed</strong> (closed {longDate(s.term.endDate)}). {opens}</>
      ) : (
        <>Today the system shows <strong>{s.term.label}, week {s.week} of {s.totalWeeks}</strong> — closes {longDate(s.term.endDate)}{SOURCE_NOTE[s.term.source]}.</>
      )}
    </div>
  );
}

export function SchoolCalendarCard() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const saved = useSchoolCalendarDoc(true);
  const thisYear = new Date().getFullYear();
  const years = [thisYear - 1, thisYear, thisYear + 1];
  const [year, setYear] = useState<number>(() => getSchoolStatus(new Date()).term.year);
  const [draft, setDraft] = useState<SchoolCalendar>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (saved.data) setDraft(saved.data.calendar); }, [saved.data]);

  const clean = useMemo(() => tidy(draft), [draft]);
  const problems = useMemo(() => allProblems(clean), [clean]);
  const dirty = JSON.stringify(clean) !== JSON.stringify(tidy(saved.data?.calendar ?? {}));

  const setDate = (name: TermName, field: keyof TermDates, value: string) =>
    setDraft(d => ({ ...d, [year]: { ...(d[String(year)] ?? {}), [name]: { ...(d[String(year)]?.[name] ?? { start: '', end: '' }), [field]: value } } }));
  /** Copies the Ministry's dates into every term of this year the admin has not filled in. */
  const fillFromMinistry = () =>
    setDraft(d => {
      const y = { ...(d[String(year)] ?? {}) };
      for (const name of TERM_NAMES) {
        const m = getMinistryTermDates(name, year);
        if (m && !y[name]?.start && !y[name]?.end) y[name] = { ...m };
      }
      return { ...d, [year]: y };
    });
  const ministryYear = TERM_NAMES.some(n => getMinistryTermDates(n, year));
  const missingFromDraft = TERM_NAMES.some(n => getMinistryTermDates(n, year) && !draft[String(year)]?.[n]?.start && !draft[String(year)]?.[n]?.end);
  const clearTerm = (name: TermName) =>
    setDraft(d => { const y = { ...(d[String(year)] ?? {}) }; delete y[name]; return { ...d, [year]: y }; });

  const save = async () => {
    if (problems.length) { toast.error('Fix the dates shown in red first.'); return; }
    setSaving(true);
    try {
      await saveSchoolCalendar(clean, { uid: user?.uid ?? '', name: user?.fullName ?? '' });
      await qc.invalidateQueries({ queryKey: SCHOOL_CALENDAR_QUERY });
      toast.success('School calendar saved. Every page now uses these term dates.');
    } catch (e) {
      toast.error(`Not saved: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-sky-50 to-white border-b border-slate-200">
        <div className="flex items-center gap-2">
          <CalendarDays size={18} className="text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">School calendar (term dates)</h2>
        </div>
        <p className="text-sm text-slate-600 mt-1">
          When each term opens and closes. The whole system uses these dates for the current term, the week of the term and the
          holidays between terms.
        </p>
      </div>
      <div className="p-4 sm:p-6 space-y-4">
        {saved.isLoading ? (
          <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Loading…</p>
        ) : (
          <>
            <TodayLine />

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Year">
              {years.map(y => (
                <button key={y} type="button" role="tab" aria-selected={y === year} onClick={() => setYear(y)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium border ${y === year ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>
                  {y}
                </button>
              ))}
            </div>

            {ministryYear && missingFromDraft && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900">
                <span>Terms left empty follow the Ministry of Education calendar for {year}.</span>
                <button type="button" onClick={fillFromMinistry} className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-100">
                  <Landmark size={14} /> Fill in the Ministry dates to edit them
                </button>
              </div>
            )}

            <div className="space-y-3">
              {TERM_NAMES.map(name => {
                const t = draft[String(year)]?.[name];
                const fallback = getTermByName(name, year);
                const ministry = getMinistryTermDates(name, year);
                const weeks = weeksBetween(t);
                const empty = !t?.start && !t?.end;
                const sameAsMinistry = !!ministry && t?.start === ministry.start && t?.end === ministry.end;
                return (
                  <fieldset key={name} className="rounded-xl border border-slate-200 p-3 sm:p-4">
                    <legend className="px-1 text-sm font-semibold text-gray-900">{name} {year}</legend>
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
                      <label className="block text-sm">
                        <span className="font-medium text-slate-700">Opening date</span>
                        <input type="date" className={`${box} mt-1`} value={t?.start ?? ''} onChange={e => setDate(name, 'start', e.target.value)} />
                      </label>
                      <label className="block text-sm">
                        <span className="font-medium text-slate-700">Closing date</span>
                        <input type="date" className={`${box} mt-1`} value={t?.end ?? ''} min={t?.start || undefined} onChange={e => setDate(name, 'end', e.target.value)} />
                      </label>
                      {(t?.start || t?.end) ? (
                        <button type="button" onClick={() => clearTerm(name)} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
                          <X size={14} /> Clear
                        </button>
                      ) : <span />}
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      {weeks ? `${weeks} weeks. ` : ''}
                      {empty && ministry
                        ? `Not set — using the Ministry calendar: ${longDate(parseYmd(ministry.start)!)} to ${longDate(parseYmd(ministry.end)!)}.`
                        : empty && fallback
                          ? `Not set — the system assumes ${longDate(fallback.startDate)} to ${longDate(fallback.endDate)}.`
                          : ministry && !sameAsMinistry
                            ? `Ministry calendar: ${longDate(parseYmd(ministry.start)!)} to ${longDate(parseYmd(ministry.end)!)}.`
                            : ministry ? 'Same as the Ministry calendar.' : ''}
                      {ministry && isMinistryEstimate(name, year) ? " (Worked out from the Ministry calendar's 89-day terms and 30-day holidays — check the circular.)" : ''}
                    </p>
                  </fieldset>
                );
              })}
            </div>

            {problems.length > 0 && (
              <ul className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800 list-disc list-inside space-y-0.5">
                {problems.map(p => <li key={p}>{p}</li>)}
              </ul>
            )}

            <p className="text-xs text-slate-500">
              A term stays the current term after it closes (results, report cards and SMS still go to it) until the next term opens.
              Changing the dates of the term you are in also changes which term new marks and registers are saved under, so set them carefully.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={save} disabled={saving || !dirty || problems.length > 0}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Save school calendar
              </button>
              {dirty && <span className="text-xs text-amber-700">Not saved yet</span>}
              {!dirty && saved.data?.updatedByName && <span className="text-xs text-slate-500">Last saved by {saved.data.updatedByName}</span>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
