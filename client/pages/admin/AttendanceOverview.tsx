// @/pages/admin/AttendanceOverview.tsx
//
// ============================================================================
//  ADMIN — ATTENDANCE OVERVIEW (WITH INTEGRATED TIMETABLE MANAGEMENT)
// ============================================================================
//
//  Top-level tabs:
//    • Attendance — the original attendance monitoring view
//        Sub-modes: daily / weekly / monthly / class
//        Stats, trend chart, class breakdown, late arrivals, subject
//        truancy, at-risk students, plus two NEW timetable monitoring
//        cards visible in daily mode:
//          – Timetable Coverage: expected periods vs marked sessions
//          – Teacher Coverage: per-teacher marked vs scheduled
//    • Periods    — the school bell schedule (CRUD + seed defaults)
//    • Holidays   — public + school holidays (CRUD + seed Zambian publics)
//
//  Tabs collapse to a bottom nav on mobile.
// ============================================================================

import { DashboardLayout } from '@/components/DashboardLayout';
import { useEmbedded } from '@/components/workspace/embedded';
import { useMemo, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Btn, Card, CardHead, Empty, Filters, Meter, Page, PageHead, PickList, SearchBox, Segmented, StatCard, StatRow, table, Tag } from '@/components/admin/kit';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import {
  useAttendanceRollupsForDate,
  useAttendanceRollupsForRange,
} from '@/hooks/useAttendanceRollup';
import { useClassRiskIndex } from '@/hooks/useStudentIndex';
import {
  exportAttendanceRecords,
  exportLateArrivals,
  exportSubjectTruancy,
  type AttendanceExportRow,
  type LateArrivalExportRow,
  type SubjectTruancyExportRow,
} from '@/utils/exportUtils';

// ── Timetable hooks & shared components ────────────────────────────
import {
  usePeriods,
  useUpsertPeriod,
  useDeletePeriod,
  useSeedDefaultPeriods,
  useResetToSchoolBell,
  useSchoolHolidays,
  useUpsertHoliday,
  useDeleteHoliday,
  useSeedZambiaHolidays,
  useTimetableCoverage,
  useTeacherCoverage,
  useSchoolDayBoard,
} from '@/hooks/useTimetable';
import {
  CoverageCard,
  UncoveredPeriodsTable,
} from '@/components/timetable/TimetableShared';
import { getCurrentAcademicTerm } from '@/utils/academicTerm';
import { SCHOOL_BELL } from '@/services/timetableModel';

import type {
  Period,
  PeriodDraft,
  HolidayDraft,
} from '@/types/timetable';
import type { AttendanceDailyRollup } from '@/types/attendance';

import {
  Download, RefreshCw,
  ChevronDown, X,
  CheckCircle2, XCircle, AlertCircle, Clock,
  Loader2, Plus, Trash2, Edit3, Calendar,
  Check, Ban, Info,
} from 'lucide-react';

// ============================================================================
// TYPES
// ============================================================================

interface AttendanceSummary {
  total: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate: number;
  classBreakdown: {
    [classId: string]: {
      classId: string;
      className: string;
      total: number;
      present: number;
      absent: number;
      late: number;
      excused: number;
      rate: number;
    };
  };
}

type ViewMode = 'daily' | 'weekly' | 'monthly' | 'class';
type ExportType = 'all' | 'late' | 'truancy';
type TopTab = 'attendance' | 'periods' | 'holidays';

interface AdvancedFilters {
  showWeekdaysOnly: boolean;
}

// ============================================================================
// HELPERS
// ============================================================================

function formatLocalYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysAgoYMD(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return formatLocalYMD(d);
}

function isWeekday(ymd: string): boolean {
  const [y, m, d] = ymd.split('-').map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return day >= 1 && day <= 5;
}

function rateClass(rate: number): string {
  if (rate >= 90) return 'text-emerald-700';
  if (rate >= 75) return 'text-amber-700';
  return 'text-red-700';
}

// ============================================================================
// EXISTING COMPONENTS (unchanged)
// ============================================================================

function RiskOverview({ classId, className }: { classId: string | undefined; className: string }) {
  const termStart = useMemo(() => formatLocalYMD(getCurrentAcademicTerm().startDate), []);
  const { atRisk, isLoading } = useClassRiskIndex(classId, className, termStart);
  if (!classId) return null;
  const high = atRisk.filter((r) => r.riskLevel === 'high').length;
  const medium = atRisk.filter((r) => r.riskLevel === 'medium').length;
  return (
    <Card className="overflow-hidden">
      <CardHead title={`At risk in ${className}`} hint="From this term's registers." right={atRisk.length > 0 && <>{high > 0 && <Tag tone="red">{high} high</Tag>}{medium > 0 && <Tag tone="amber">{medium} medium</Tag>}</>} />
      {isLoading ? (
        <div className="flex justify-center border-t border-slate-100 py-10"><Loader2 size={22} className="animate-spin text-blue-600" /></div>
      ) : atRisk.length === 0 ? (
        <p className="border-t border-slate-100 px-4 py-6 text-sm text-slate-500 sm:px-6">No learner in this class is at risk.</p>
      ) : (
        <ul className="divide-y divide-slate-100 border-t border-slate-100">
          {atRisk.slice(0, 10).map((risk) => (
            <li key={risk.studentId} className="flex items-start gap-3 px-4 py-3 sm:px-6">
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-900">{risk.studentName}</p><p className="mt-0.5 text-[13px] text-slate-500">{risk.riskFactors.join(' · ')}</p></div>
              <Tag tone={risk.riskLevel === 'high' ? 'red' : 'amber'}>{risk.riskLevel === 'high' ? 'High' : 'Medium'}</Tag>
            </li>
          ))}
          {atRisk.length > 10 && <li className="px-4 py-3 text-[13px] text-slate-500 sm:px-6">and {atRisk.length - 10} more</li>}
        </ul>
      )}
    </Card>
  );
}

interface ChartPoint {
  date: string;
  total: number;
  present: number;
  late: number;
  rate: number;
}

/** Attendance per school day, the last week. The scale starts at 0, with 80% marked. */
function AttendanceChart({ data }: { data: ChartPoint[] }) {
  const days = data.filter((d) => isWeekday(d.date)).slice(-7);
  if (days.length === 0) return null;
  const average = Math.round(days.reduce((a, b) => a + b.rate, 0) / days.length);
  return (
    <Card className="flex flex-col">
      <CardHead title="Last school days" hint={`Average ${average}% in school`} />
      <div className="relative mx-4 mb-5 flex min-h-[208px] flex-1 items-stretch gap-2 sm:mx-6 sm:gap-4">
        {days.map((day) => {
          const [y, m, d] = day.date.split('-').map(Number);
          const dt = new Date(y, m - 1, d);
          return (
            <div key={day.date} title={`${day.present + day.late} of ${day.total} learners`} className="flex min-w-0 flex-1 flex-col items-center">
              <span className="mb-1.5 text-[13px] font-semibold tabular-nums text-slate-900">{Math.round(day.rate)}%</span>
              <span className="relative w-full max-w-[56px] flex-1 overflow-hidden rounded-lg bg-slate-100"><span className={cn('absolute inset-x-0 bottom-0 rounded-lg', day.rate >= 80 ? 'bg-blue-600' : 'bg-amber-500')} style={{ height: `${day.rate}%` }} /></span>
              <span className="mt-2 whitespace-nowrap text-xs text-slate-500">{dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function ClassBreakdownTable({ data }: { data: AttendanceSummary['classBreakdown'] }) {
  const classes = Object.values(data).sort((a, b) => a.className.localeCompare(b.className));
  return (
    <Card className="overflow-hidden">
      <CardHead title="By class" hint="From the daily registers." />
      <div className={table.wrap}>
        <table className={table.table}>
          <thead className={table.head}><tr>
            <th className={table.th}>Class</th><th className={cn(table.th, 'hidden w-[30%] sm:table-cell')}>In school</th><th className={cn(table.th, 'text-right')}>Rate</th><th className={cn(table.th, 'text-right')}>Present</th><th className={cn(table.th, 'text-right')}>Absent</th><th className={cn(table.th, 'text-right')}>Late</th><th className={cn(table.th, 'hidden text-right sm:table-cell')}>Excused</th><th className={cn(table.th, 'hidden text-right md:table-cell')}>Learners</th>
          </tr></thead>
          <tbody className={table.body}>
            {classes.map((cls) => (
              <tr key={cls.classId} className={table.row}>
                <td className={cn(table.td, 'whitespace-nowrap font-semibold text-slate-900')}>{cls.className}</td>
                <td className={cn(table.td, 'hidden sm:table-cell')}><Meter value={cls.rate} tone={cls.rate >= 90 ? 'green' : cls.rate >= 75 ? 'amber' : 'red'} /></td>
                <td className={cn(table.td, 'text-right font-semibold tabular-nums', rateClass(cls.rate))}>{cls.rate}%</td>
                <td className={cn(table.td, 'text-right tabular-nums')}>{cls.present}</td>
                <td className={cn(table.td, 'text-right tabular-nums')}>{cls.absent}</td>
                <td className={cn(table.td, 'text-right tabular-nums')}>{cls.late}</td>
                <td className={cn(table.td, 'hidden text-right tabular-nums sm:table-cell')}>{cls.excused}</td>
                <td className={cn(table.td, 'hidden text-right tabular-nums md:table-cell')}>{cls.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

interface LateArrivalRow {
  studentId: string;
  studentName: string;
  className: string;
  date: string;
  firstPeriodSubject: string;
}

const shortDate = (ymd: string) => new Date(`${ymd}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/** Absent at the daily register, but in class for the first period. */
function LateArrivalsView({ lateArrivals }: { lateArrivals: LateArrivalRow[] }) {
  return (
    <Card className="overflow-hidden">
      <CardHead title="Late arrivals" hint="Absent at the daily register, present in the first lesson." right={<Tag tone="amber">{lateArrivals.length}</Tag>} />
      <ul className="divide-y divide-slate-100 border-t border-slate-100">
        {lateArrivals.slice(0, 10).map((late, i) => (
          <li key={`${late.studentId}-${late.date}-${i}`} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{late.studentName}</p><p className="truncate text-[13px] text-slate-500">{late.className} · came for {late.firstPeriodSubject}</p></div>
            <span className="shrink-0 text-[13px] text-slate-500">{shortDate(late.date)}</span>
          </li>
        ))}
        {lateArrivals.length > 10 && <li className="px-4 py-3 text-[13px] text-slate-500 sm:px-6">and {lateArrivals.length - 10} more. Export to see them all.</li>}
      </ul>
    </Card>
  );
}

interface SubjectAlertRow {
  studentId: string;
  studentName: string;
  className: string;
  subject: string;
  rate: number;
  missed: number;
  total: number;
}

function SubjectTruancyView({ truancy }: { truancy: SubjectAlertRow[] }) {
  return (
    <Card className="overflow-hidden">
      <CardHead title="Missing lessons" hint="Learners with low attendance in one subject." right={<Tag tone="amber">{truancy.length}</Tag>} />
      <ul className="divide-y divide-slate-100 border-t border-slate-100">
        {truancy.slice(0, 10).map((item, i) => (
          <li key={`${item.studentId}-${item.subject}-${i}`} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{item.studentName}</p><p className="truncate text-[13px] text-slate-500">{item.className} · {item.subject}, missed {item.missed} of {item.total}</p></div>
            <span className={cn('shrink-0 text-sm font-semibold tabular-nums', rateClass(item.rate))}>{Math.round(item.rate)}%</span>
          </li>
        ))}
        {truancy.length > 10 && <li className="px-4 py-3 text-[13px] text-slate-500 sm:px-6">and {truancy.length - 10} more. Export to see them all.</li>}
      </ul>
    </Card>
  );
}

// ============================================================================
// NEW — PERIODS TAB
// ============================================================================

export function PeriodsTab() {
  const { year } = getCurrentAcademicTerm();
  const periodsQ = usePeriods(year, { includeInactive: true });
  const upsert = useUpsertPeriod();
  const remove = useDeletePeriod();
  const seed = useSeedDefaultPeriods();
  const reset = useResetToSchoolBell();
  const [notice, setNotice] = useState<string | null>(null);

  const [editing, setEditing] = useState<PeriodDraft | null>(null);
  const [error, setError] = useState<string | null>(null);

  const periods = periodsQ.data ?? [];

  const startNew = () => {
    // Lessons are P1..P8; breaks are not numbered.
    const used = new Set(periods.filter(p => p.kind === 'lesson').map(p => p.order));
    const nextOrder = [1, 2, 3, 4, 5, 6, 7, 8].find(n => !used.has(n)) ?? 8;
    const std = SCHOOL_BELL.find(r => r.kind === 'lesson' && r.order === nextOrder)!;
    setEditing({
      order: nextOrder,
      name: `P${nextOrder}`,
      startTime: std.startTime,
      endTime: std.endTime,
      kind: 'lesson',
      academicYear: year,
      isActive: true,
    });
    setError(null);
  };

  const save = async () => {
    if (!editing) return;
    setError(null);
    try {
      await upsert.mutateAsync(editing);
      setEditing(null);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to save period.');
    }
  };

  const del = async (id: string) => {
    if (!confirm('Delete this period? Blocked if any timetable entry uses it.')) return;
    setError(null);
    try {
      await remove.mutateAsync(id);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to delete period.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold text-gray-900">Bell Schedule — {year}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            School day 07:20–13:00: P1–P4 (40 min each), Break 10:00–10:20 (not a period), P5–P8 ending 13:00.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={async () => {
              setError(null);
              setNotice(null);
              try {
                if (periods.length === 0) {
                  await seed.mutateAsync(year);
                  setNotice('School bell schedule added.');
                  return;
                }
                if (!confirm('Set the bell schedule to P1–P4 07:20–10:00, Break 10:00–10:20, P5–P8 10:20–13:00? Timetable rows and registers move with their lessons.')) return;
                const r = await reset.mutateAsync(year);
                setNotice(r.periods === 0
                  ? 'The bell schedule already matches the school day.'
                  : `Bell schedule updated; moved ${r.rows} timetable row(s) and ${r.registers} register(s).`);
              } catch (e: any) {
                setError(e?.message ?? 'Could not apply the bell schedule.');
              }
            }}
            disabled={seed.isPending || reset.isPending}
            title="P1–P4 07:20–10:00, Break 10:00–10:20, P5–P8 10:20–13:00"
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50 flex items-center gap-1.5"
          >
            {seed.isPending || reset.isPending ? <Loader2 size={14} className="animate-spin" /> : <Calendar size={14} />}
            Apply school bell schedule
          </button>
          <button onClick={startNew} className="px-3 py-2 text-sm bg-blue-600 text-white rounded-xl hover:bg-blue-700 flex items-center gap-1.5">
            <Plus size={14} /> Add period
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</div>
      )}

      {periodsQ.isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="animate-spin text-blue-600" size={24} />
        </div>
      ) : periods.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <Info className="text-slate-400 mx-auto mb-2" size={28} />
          <p className="text-sm text-slate-600">
            No periods yet. Use <span className="font-medium">Apply school bell schedule</span> to add P1–P8 and the break.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Period', 'Name', 'Start', 'End', 'Kind', 'Status', ''].map(h => (
                  <th key={h} className="text-left px-4 py-2 text-xs font-semibold text-slate-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {periods.map(p => (
                <tr key={p.id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-2 text-sm tabular-nums">{p.kind === 'lesson' ? p.order : '—'}</td>
                  <td className="px-4 py-2 text-sm font-medium">{p.name}</td>
                  <td className="px-4 py-2 text-sm tabular-nums">{p.startTime}</td>
                  <td className="px-4 py-2 text-sm tabular-nums">{p.endTime}</td>
                  <td className="px-4 py-2 text-sm capitalize">{p.kind}</td>
                  <td className="px-4 py-2 text-xs">
                    {p.isActive
                      ? <span className="px-2 py-0.5 rounded-full bg-green-50 text-green-700">Active</span>
                      : <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">Inactive</span>}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button onClick={() => setEditing({ ...p, id: p.id })} className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Edit">
                      <Edit3 size={14} />
                    </button>
                    <button onClick={() => del(p.id)} disabled={remove.isPending} className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <PeriodEditorDialog
          draft={editing}
          onChange={setEditing}
          onSave={save}
          onClose={() => setEditing(null)}
          saving={upsert.isPending}
        />
      )}
    </div>
  );
}

function PeriodEditorDialog({
  draft, onChange, onSave, onClose, saving,
}: {
  draft: PeriodDraft;
  onChange: (d: PeriodDraft) => void;
  onSave: () => void;
  onClose: () => void;
  saving: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">{draft.id ? 'Edit period' : 'New period'}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Period number (1–8)</span>
              <input type="number" min={1} max={8} value={draft.kind === 'lesson' ? draft.order : ''}
                disabled={draft.kind !== 'lesson'}
                placeholder={draft.kind !== 'lesson' ? 'not a period' : undefined}
                onChange={e => onChange({ ...draft, order: Math.min(8, Math.max(1, Number(e.target.value) || 1)) })}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Name</span>
              <input value={draft.name}
                onChange={e => onChange({ ...draft, name: e.target.value })}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Start</span>
              <input type="time" min="07:20" max="13:00" value={draft.startTime}
                onChange={e => onChange({ ...draft, startTime: e.target.value })}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">End</span>
              <input type="time" min="07:20" max="13:00" value={draft.endTime}
                onChange={e => onChange({ ...draft, endTime: e.target.value })}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Kind</span>
            <select value={draft.kind}
              onChange={e => {
                const kind = e.target.value as PeriodDraft['kind'];
                onChange({ ...draft, kind, order: kind === 'lesson' ? (draft.order || 1) : 0 });
              }}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white">
              <option value="lesson">Lesson</option>
              <option value="break">Break</option>
              <option value="assembly">Assembly</option>
              <option value="lunch">Lunch</option>
            </select>
          </label>
          <label className="flex items-center gap-2 pt-1">
            <input type="checkbox" checked={draft.isActive}
              onChange={e => onChange({ ...draft, isActive: e.target.checked })}
              className="rounded border-slate-200 text-blue-600" />
            <span className="text-sm text-slate-700">Active</span>
          </label>
        </div>
        <div className="px-5 py-3 border-t border-slate-100 flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg">Cancel</button>
          <button onClick={onSave} disabled={saving}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-50 flex items-center gap-1.5">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// NEW — HOLIDAYS TAB
// ============================================================================

export function HolidaysTab() {
  const { year } = getCurrentAcademicTerm();
  const holidaysQ = useSchoolHolidays({ year });
  const upsert = useUpsertHoliday();
  const remove = useDeleteHoliday();
  const seed = useSeedZambiaHolidays();

  const [editing, setEditing] = useState<HolidayDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seedMsg, setSeedMsg] = useState<string | null>(null);

  const holidays = holidaysQ.data ?? [];

  const startNew = () => {
    const today = formatLocalYMD(new Date());
    setEditing({ name: '', startDate: today, endDate: today, kind: 'public' });
    setError(null);
    setSeedMsg(null);
  };

  const save = async () => {
    if (!editing) return;
    setError(null);
    try {
      await upsert.mutateAsync(editing);
      setEditing(null);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to save holiday.');
    }
  };

  const del = async (id: string) => {
    if (!confirm('Delete this holiday?')) return;
    setError(null);
    try {
      await remove.mutateAsync(id);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to delete holiday.');
    }
  };

  const runSeed = async () => {
    setError(null);
    setSeedMsg(null);
    try {
      const result = await seed.mutateAsync(year);
      setSeedMsg(
        result.written === 0
          ? `All ${year} Zambian public holidays are already present.`
          : `Seeded ${result.written} holiday${result.written === 1 ? '' : 's'} for ${year}. Skipped ${result.skipped} already present.`,
      );
    } catch (e: any) {
      setError(e?.message ?? 'Failed to seed holidays.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold text-gray-900">School Holidays — {year}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Public + school holidays block lessons and attendance on the affected dates.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={runSeed} disabled={seed.isPending}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50 flex items-center gap-1.5">
            {seed.isPending ? <Loader2 size={14} className="animate-spin" /> : <Calendar size={14} />}
            Add Zambian holidays
          </button>
          <button onClick={startNew} className="px-3 py-2 text-sm bg-blue-600 text-white rounded-xl hover:bg-blue-700 flex items-center gap-1.5">
            <Plus size={14} /> Add holiday
          </button>
        </div>
      </div>

      {seedMsg && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800 flex items-center gap-2">
          <Check size={16} /> {seedMsg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {holidaysQ.isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="animate-spin text-blue-600" size={24} />
        </div>
      ) : holidays.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <Info className="text-slate-400 mx-auto mb-2" size={28} />
          <p className="text-sm text-slate-600">
            No holidays for {year}. Use <span className="font-medium">Add Zambian holidays</span> to add the standard national holidays, then add school-specific ones manually.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full min-w-[520px]">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Name', 'From', 'To', 'Kind', ''].map(h => (
                  <th key={h} className="text-left px-4 py-2 text-xs font-semibold text-slate-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {holidays.map(h => (
                <tr key={h.id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-2 text-sm font-medium text-gray-900">{h.name}</td>
                  <td className="px-4 py-2 text-sm tabular-nums">{h.startDate}</td>
                  <td className="px-4 py-2 text-sm tabular-nums">{h.endDate}</td>
                  <td className="px-4 py-2 text-xs capitalize">
                    <span className={`px-2 py-0.5 rounded-full ${
                      h.kind === 'public' ? 'bg-blue-50 text-blue-700'
                      : h.kind === 'school' ? 'bg-blue-50 text-blue-700'
                      : 'bg-amber-50 text-amber-700'
                    }`}>{h.kind}</span>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button onClick={() => setEditing({ ...h, id: h.id })} className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Edit">
                      <Edit3 size={14} />
                    </button>
                    <button onClick={() => del(h.id)} disabled={remove.isPending} className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <HolidayEditorDialog
          draft={editing}
          onChange={setEditing}
          onSave={save}
          onClose={() => setEditing(null)}
          saving={upsert.isPending}
        />
      )}
    </div>
  );
}

function HolidayEditorDialog({
  draft, onChange, onSave, onClose, saving,
}: {
  draft: HolidayDraft;
  onChange: (d: HolidayDraft) => void;
  onSave: () => void;
  onClose: () => void;
  saving: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">{draft.id ? 'Edit holiday' : 'New holiday'}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <div className="p-5 space-y-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Name</span>
            <input value={draft.name}
              onChange={e => onChange({ ...draft, name: e.target.value })}
              placeholder="e.g. School Founders' Day"
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600">From</span>
              <input type="date" value={draft.startDate}
                onChange={e => onChange({ ...draft, startDate: e.target.value })}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">To</span>
              <input type="date" value={draft.endDate}
                onChange={e => onChange({ ...draft, endDate: e.target.value })}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Kind</span>
            <select value={draft.kind}
              onChange={e => onChange({ ...draft, kind: e.target.value as HolidayDraft['kind'] })}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white">
              <option value="public">Public holiday</option>
              <option value="school">School holiday</option>
              <option value="exam-week">Exam week</option>
            </select>
          </label>
        </div>
        <div className="px-5 py-3 border-t border-slate-100 flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg">Cancel</button>
          <button onClick={onSave}
            disabled={saving || !draft.name.trim() || !draft.startDate || !draft.endDate}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-50 flex items-center gap-1.5">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function AttendanceOverview() {
  useAuth();
  // As a tab of "Attendance" this page shows attendance only:
  // Periods, Holidays and the Timetable generator are tabs of the workspace itself.
  const embedded = useEmbedded();

  const [topTabState, setTopTab] = useState<TopTab>('attendance');
  const topTab: TopTab = embedded ? 'attendance' : topTabState;
  const [viewMode, setViewMode] = useState<ViewMode>('daily');
  const [selectedDate, setSelectedDate] = useState(() => formatLocalYMD(new Date()));
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>(() => ({
    start: daysAgoYMD(7),
    end: formatLocalYMD(new Date()),
  }));
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilters>({
    showWeekdaysOnly: true,
  });

  const isDaily = viewMode === 'daily';

  const dailyQuery = useAttendanceRollupsForDate(selectedDate);
  const rangeQuery = useAttendanceRollupsForRange(dateRange.start, dateRange.end);

  const rollupsQuery = isDaily ? dailyQuery : rangeQuery;
  const rollups: AttendanceDailyRollup[] = rollupsQuery.data;

  const trendRange = useMemo(
    () => ({ start: daysAgoYMD(6), end: formatLocalYMD(new Date()) }),
    [],
  );
  const trendQuery = useAttendanceRollupsForRange(trendRange.start, trendRange.end);
  const trendRollups = isDaily ? trendQuery.data : [];

  // ── Timetable coverage (only in daily view) ────────────────────────
  const coverageQ = useTimetableCoverage(isDaily ? selectedDate : undefined);
  // Every class (also those that marked nothing) for the daily register list.
  const dayBoardQ = useSchoolDayBoard(selectedDate);
  const noDailyRegister = (dayBoardQ.data?.dayOfWeek && !dayBoardQ.data.holiday)
    ? dayBoardQ.data.classes.filter(c => !c.dailyTaken)
    : [];
  const teacherCoverageQ = useTeacherCoverage(isDaily ? selectedDate : undefined);

  const classOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rollups) {
      if (!map.has(r.classId)) map.set(r.classId, r.className);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [rollups]);

  const selectedClassName = useMemo(() => {
    if (selectedClass === 'all') return '';
    return classOptions.find((c) => c.id === selectedClass)?.name ?? '';
  }, [selectedClass, classOptions]);

  const filteredRollups = useMemo(() => {
    let result = rollups;
    if (selectedClass !== 'all') result = result.filter((r) => r.classId === selectedClass);
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter((r) => r.className.toLowerCase().includes(term));
    }
    if (advancedFilters.showWeekdaysOnly) result = result.filter((r) => isWeekday(r.date));
    return result;
  }, [rollups, selectedClass, searchTerm, advancedFilters.showWeekdaysOnly]);

  const summary = useMemo((): AttendanceSummary => {
    let total = 0, present = 0, absent = 0, late = 0, excused = 0;
    const classBreakdown: AttendanceSummary['classBreakdown'] = {};
    for (const r of filteredRollups) {
      const d = r.daily;
      if (!d) continue;
      total += d.total; present += d.present; absent += d.absent; late += d.late; excused += d.excused;
      classBreakdown[r.classId] = {
        classId: r.classId, className: r.className,
        total: d.total, present: d.present, absent: d.absent, late: d.late, excused: d.excused,
        rate: Math.round(d.rate),
      };
    }
    return {
      total, present, absent, late, excused,
      rate: total > 0 ? ((present + late) / total) * 100 : 0,
      classBreakdown,
    };
  }, [filteredRollups]);

  const trendData: ChartPoint[] = useMemo(() => {
    if (!isDaily) return [];
    const byDate = new Map<string, { total: number; present: number; late: number }>();
    for (const r of trendRollups) {
      if (selectedClass !== 'all' && r.classId !== selectedClass) continue;
      if (!r.daily) continue;
      const acc = byDate.get(r.date) ?? { total: 0, present: 0, late: 0 };
      acc.total += r.daily.total;
      acc.present += r.daily.present;
      acc.late += r.daily.late;
      byDate.set(r.date, acc);
    }
    return Array.from(byDate.entries()).map(([date, acc]) => ({
      date, total: acc.total, present: acc.present, late: acc.late,
      rate: acc.total > 0 ? ((acc.present + acc.late) / acc.total) * 100 : 0,
    })).sort((a, b) => a.date.localeCompare(b.date));
  }, [trendRollups, isDaily, selectedClass]);

  const lateArrivals: LateArrivalRow[] = useMemo(() => {
    const seen = new Set<string>();
    const out: LateArrivalRow[] = [];
    for (const r of filteredRollups) {
      for (const la of r.lateArrivals ?? []) {
        const key = `${la.studentId}_${r.date}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({
          studentId: la.studentId, studentName: la.studentName,
          className: r.className, date: r.date,
          firstPeriodSubject: la.firstPeriodSubject,
        });
      }
    }
    return out.sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredRollups]);

  const subjectAlerts: SubjectAlertRow[] = useMemo(() => {
    const map = new Map<string, {
      studentId: string; studentName: string; className: string; subject: string;
      missed: number; total: number;
    }>();
    for (const r of filteredRollups) {
      for (const sa of r.subjectAlerts ?? []) {
        const key = `${sa.studentId}_${sa.subject}`;
        const acc = map.get(key) ?? {
          studentId: sa.studentId, studentName: sa.studentName,
          className: r.className, subject: sa.subject, missed: 0, total: 0,
        };
        acc.missed += sa.missed;
        acc.total += sa.total;
        map.set(key, acc);
      }
    }
    return Array.from(map.values())
      .map((a) => ({ ...a, rate: a.total > 0 ? ((a.total - a.missed) / a.total) * 100 : 0 }))
      .sort((a, b) => a.rate - b.rate);
  }, [filteredRollups]);

  const handleRefresh = async () => {
    await rollupsQuery.refetch();
    if (isDaily) {
      await trendQuery.refetch();
      await coverageQ.refetch();
      await teacherCoverageQ.refetch();
    }
  };

  const handleExport = (type: ExportType) => {
    const filename = `attendance_${selectedDate}`;
    switch (type) {
      case 'all': {
        const rows: AttendanceExportRow[] = filteredRollups
          .filter((r) => r.daily)
          .map((r) => ({
            studentId: '', studentName: '', classId: r.classId, className: r.className,
            date: r.date, status: '', attendanceType: 'daily',
            markedBy: '', markedByName: r.periodicTotals.distinctTeachers.join(', '),
            timestamp: r.updatedAt,
          }));
        exportAttendanceRecords(rows, filename, advancedFilters.showWeekdaysOnly);
        break;
      }
      case 'late': {
        const rows: LateArrivalExportRow[] = lateArrivals.map((l) => ({
          studentId: l.studentId, studentName: l.studentName, className: l.className,
          date: l.date, dailyStatus: 'absent', firstPeriodStatus: 'present',
        }));
        exportLateArrivals(rows, `late_arrivals_${selectedDate}`);
        break;
      }
      case 'truancy': {
        const rows: SubjectTruancyExportRow[] = subjectAlerts.map((s) => ({
          studentId: s.studentId, studentName: s.studentName, className: s.className,
          subject: s.subject, teacherName: '', totalSessions: s.total,
          attended: s.total - s.missed, missed: s.missed,
          attendanceRate: s.rate, trend: 'stable' as const,
        }));
        exportSubjectTruancy(rows, `subject_truancy_${selectedDate}`);
        break;
      }
    }
  };

  const isLoading = rollupsQuery.isLoading;
  const isError = rollupsQuery.isError;

  const dateLabel = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const share = (n: number) => `${summary.total > 0 ? Math.round((n / summary.total) * 100) : 0}% of ${summary.total.toLocaleString()}`;
  const dateInput = 'h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base font-medium text-slate-800 sm:w-auto sm:text-sm';

  return (
    <DashboardLayout activeTab="attendance">
      <Page>
        <PageHead title="Attendance Overview" about="Registers taken by teachers: daily and lesson attendance, late arrivals and missed lessons.">
          <Btn className="h-11 w-11 px-0" aria-label="Refresh" title="Refresh" onClick={handleRefresh} disabled={isLoading}><RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} /></Btn>
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700"><Download size={16} /> Export <ChevronDown size={15} /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-xl">
              <DropdownMenuItem className="py-2.5" onSelect={() => handleExport('all')}>All registers</DropdownMenuItem>
              <DropdownMenuItem className="py-2.5" onSelect={() => handleExport('late')}>Late arrivals</DropdownMenuItem>
              <DropdownMenuItem className="py-2.5" onSelect={() => handleExport('truancy')}>Missing lessons</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </PageHead>

        {/* On its own (outside the Attendance & Timetable tabs) the page has these too */}
        {!embedded && <Segmented<TopTab> label="Section" value={topTab} onChange={setTopTab} options={[{ value: 'attendance', label: 'Attendance' }, { value: 'periods', label: 'Periods' }, { value: 'holidays', label: 'Holidays' }]} />}
        {topTab === 'periods' && <PeriodsTab />}
        {topTab === 'holidays' && <HolidaysTab />}

        {topTab === 'attendance' && (
          <>
            <Filters>
              <Segmented<ViewMode> label="Period" value={viewMode} onChange={setViewMode} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }, { value: 'class', label: 'Class' }]} />
              {isDaily ? (
                <input type="date" aria-label="Date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className={dateInput} />
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <input type="date" aria-label="From" value={dateRange.start} onChange={(e) => setDateRange((prev) => ({ ...prev, start: e.target.value }))} className={dateInput} />
                  to
                  <input type="date" aria-label="To" value={dateRange.end} onChange={(e) => setDateRange((prev) => ({ ...prev, end: e.target.value }))} className={dateInput} />
                </div>
              )}
              <PickList label="Class" className="sm:w-44" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
                <option value="all">All classes</option>
                {classOptions.map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
              </PickList>
              <SearchBox value={searchTerm} onChange={setSearchTerm} placeholder="Find a class" className="sm:w-52" />
              <label className="flex h-11 cursor-pointer items-center gap-2.5 text-sm text-slate-700"><input type="checkbox" checked={advancedFilters.showWeekdaysOnly} onChange={(e) => setAdvancedFilters({ showWeekdaysOnly: e.target.checked })} className="h-4 w-4 rounded accent-blue-600" /> Monday to Friday only</label>
            </Filters>

            {isError && <p role="alert" className="rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-800">The attendance could not be loaded. Press Refresh to try again.</p>}

            <StatRow className="sm:grid-cols-4">
              <StatCard label="Present" value={summary.present.toLocaleString()} hint={share(summary.present)} tone="green" icon={<CheckCircle2 size={18} />} />
              <StatCard label="Absent" value={summary.absent.toLocaleString()} hint={share(summary.absent)} tone="red" icon={<XCircle size={18} />} />
              <StatCard label="Late" value={summary.late.toLocaleString()} hint={share(summary.late)} tone="amber" icon={<Clock size={18} />} />
              <StatCard label="Excused" value={summary.excused.toLocaleString()} hint={share(summary.excused)} tone="gray" icon={<Info size={18} />} />
            </StatRow>

            {isDaily && noDailyRegister.length > 0 && (
              <div className="rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-900">
                <p className="font-semibold">{noDailyRegister.length === 1 ? '1 class has' : `${noDailyRegister.length} classes have`} not taken the daily register</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">{noDailyRegister.map(c => <span key={c.classId ?? c.className} className="rounded-full bg-white px-3 py-1 text-[13px]">{c.className}</span>)}</div>
              </div>
            )}

            {Object.keys(summary.classBreakdown).length > 0
              ? <ClassBreakdownTable data={summary.classBreakdown} />
              : !isLoading && !isDaily && <Card><Empty icon={<Calendar size={22} />} title="No daily registers in these dates" /></Card>}

            {isDaily && (
              <div className="grid gap-5 sm:gap-6 lg:grid-cols-2">
                {trendData.length > 0 && <AttendanceChart data={trendData} />}
                <div className={trendData.length > 0 ? undefined : 'lg:col-span-2'}><CoverageCard rows={coverageQ.data ?? []} dateLabel={dateLabel} loading={coverageQ.isLoading} /></div>
              </div>
            )}

            <RiskOverview classId={selectedClass === 'all' ? undefined : selectedClass} className={selectedClassName} />
            {(lateArrivals.length > 0 || subjectAlerts.length > 0) && (
              <div className="grid items-start gap-5 sm:gap-6 lg:grid-cols-2">
                {lateArrivals.length > 0 && <LateArrivalsView lateArrivals={lateArrivals} />}
                {subjectAlerts.length > 0 && <SubjectTruancyView truancy={subjectAlerts} />}
              </div>
            )}
            {isDaily && (teacherCoverageQ.data?.length ?? 0) > 0 && <UncoveredPeriodsTable rows={teacherCoverageQ.data ?? []} loading={teacherCoverageQ.isLoading} />}
            {selectedClass === 'all' && <p className="text-[13px] text-slate-500">Choose a class to see which of its learners are at risk.</p>}
          </>
        )}
      </Page>
    </DashboardLayout>
  );
}
