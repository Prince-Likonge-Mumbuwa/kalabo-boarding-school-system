// @/pages/AdminDashboard.tsx — the school's nerve centre.
//
//   ┌ dark band: school · live clock · term & week · 5 vital signs ─────────┐
//   │ NEEDS ATTENTION — only what's wrong, worst first, each opens the fix  │
//   ├ TODAY ──────────────┬ THIS TERM ───────────────┬ LEARNERS & SCHOOL ──┤
//   │ attendance, trend,  │ timeline, results entry, │ at risk, enrolment,  │
//   │ registers, lessons  │ publish results, pass-   │ sponsors, data       │
//   │ by period, staff    │ rate trend, forms, subj. │ quality, activity    │
//   └─────────────────────┴──────────────────────────┴──────────────────────┘
//
// Calculations: services/nerveCentre.ts (tested). Data: hooks/useNerveCentre.ts.
// "Head teacher" focus puts the term (performance) first; "Operations" puts
// today (registers, lessons, staff) first — remembered per browser.

import { SCHOOL_NAME as SCHOOL_NAME_TITLE } from '@/lib/school';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  CalendarClock,
  Check,
  ClipboardCheck,
  Copy,
  GraduationCap,
  HeartPulse,
  Megaphone,
  MessageCircle,
  RefreshCw,
  School,
  ShieldAlert,
  UserX,
  Users,
} from '@/components/icons';
import { DashboardLayout } from '@/components/DashboardLayout';
import { HeroBand } from '@/components/home/HeroBand';
import { RingStat } from '@/components/home/RingStat';
import { IconCalendarCheck, IconCalendarTime, IconChartBar, IconFileText, IconSchool } from '@tabler/icons-react';
import { AnnouncementModal } from '@/components/AnnouncementModal';
import { PublishResultsPanel } from '@/components/results/PublishResultsPanel';
import { useAuth } from '@/hooks/useAuth';
import { useNerveCentre } from '@/hooks/useNerveCentre';
import { pickTermConfig } from '@/services/resultsGrid';
import { countdownTo } from '@/services/resultsDeadlines';
import { unlistedSponsorNames } from '@/services/guidancePlan';
import {
  admittedSince,
  attendanceByDay,
  attendanceToday,
  buildAttention,
  dailyBrief,
  dataQuality,
  enrolmentByForm,
  examSetupProblems,
  formPerformance,
  latestTest,
  learnerAttendance,
  learnersAtRisk,
  lessonsFromBoard,
  resultsTrend,
  sponsorSplit,
  staffToday,
  subjectPerformance,
  termTimeline,
  EXAM_SHORT,
} from '@/services/nerveCentre';
import { AttentionStrip, Change, EnrolmentBars, LiveClock, MeterRow, Panel, Sparkline, Timeline, TrendChart, VIZ } from '@/components/nerve/NervePanels';
import { CountdownText } from '@/components/results/DeadlineCountdown';
import { cn } from '@/lib/utils';

const SCHOOL = SCHOOL_NAME_TITLE;
type Focus = 'head' | 'ops';
const FOCUS_KEY = 'nerve-centre-focus';

function useMinuteTick() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const greeting = (d: Date) => (d.getHours() < 12 ? 'Good morning' : d.getHours() < 17 ? 'Good afternoon' : 'Good evening');
const ago = (d: Date | null, now: Date) => {
  if (!d) return '';
  const s = Math.max(0, Math.round((now.getTime() - d.getTime()) / 1000));
  return s < 60 ? 'just now' : s < 3600 ? `${Math.round(s / 60)} min ago` : d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const now = useMinuteTick();
  const nc = useNerveCentre(now);
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const [copied, setCopied] = useState(false);
  const [focus, setFocus] = useState<Focus>(() => {
    try {
      return (localStorage.getItem(FOCUS_KEY) as Focus) || 'head';
    } catch {
      return 'head';
    }
  });
  const chooseFocus = (f: Focus) => {
    setFocus(f);
    try {
      localStorage.setItem(FOCUS_KEY, f);
    } catch {
      /* private window: not remembered */
    }
  };

  // ---------- derived ----------
  const classes = nc.classes.data ?? [];
  const learners = nc.learners.data ?? [];
  const regs = nc.registers.data ?? [];
  const board = nc.board.data;
  const schoolDay = !!board && board.dayOfWeek !== null && !board.holiday;

  const d = useMemo(() => {
    const att = nc.registers.data ? attendanceToday(regs, classes, nc.today) : null;
    const lessons = board ? lessonsFromBoard(board.classes, now) : null;
    const config = pickTermConfig((nc.configs.data ?? []) as any[], nc.term.term, nc.term.year) ?? null;
    const timeline = termTimeline({ start: nc.term.startDate, end: nc.term.endDate, today: now, config, holidays: nc.holidays.data ?? [] });
    const trend = resultsTrend(nc.rowsThis.data ?? [], nc.rowsLast.data ?? []);
    const latest = latestTest(trend);
    const forms = latest ? formPerformance(nc.rowsThis.data ?? [], latest.exam, classes) : [];
    const subjects = subjectPerformance(nc.rowsThis.data ?? []);
    const atRisk = nc.learners.data && nc.rowsThis.data ? learnersAtRisk(nc.rowsThis.data, learnerAttendance(regs), learners) : [];
    const staff = nc.teachers.data && nc.slots.data ? staffToday(nc.teachers.data, nc.slots.data, classes) : null;
    const examProblems = nc.configs.data ? examSetupProblems(nc.configs.data as any[], nc.term.label) : [];
    const enrol = enrolmentByForm(learners);
    const sponsors = sponsorSplit(learners, nc.sponsorList);
    const dq = dataQuality(learners, classes, nc.sponsorList);
    const unlisted = unlistedSponsorNames(learners as any, nc.sponsorList).reduce((n, u) => n + u.count, 0);
    const deadlines = (nc.monitor.deadlines ?? []).map(x => ({
      exam: x.examType,
      deadline: x.deadline,
      overdue: x.status.state === 'overdue',
      dueSoon: x.status.state === 'due-soon' || x.status.state === 'due-today',
      done: x.done,
      total: x.total,
      teachersBehind: nc.monitor.teacherProgress.filter(t => t.missingEntries.some(e => e.examType === x.examType)).length,
      teachersOverdue: x.teachersOverdue,
      countdown: x.deadline ? countdownTo(x.deadline, now)?.short.replace(/ \d+s$/, '') : undefined,
    }));
    const attention = buildAttention({
      now,
      schoolDay,
      holidayName: board?.holiday?.name ?? null,
      attendance: att,
      lessons,
      results: nc.monitor.isLoading ? null : { deadlines },
      examProblems,
      staff,
      smsFailedWeek: nc.sms.data ?? 0,
      sponsorNamesNotListed: unlisted,
      sponsorCodesExpiring: nc.codes.data ?? 0,
      atRisk: atRisk.length,
      noGuardianPhone: dq.find(q => q.id === 'phone')?.count ?? 0,
    });
    return { att, lessons, config, timeline, trend, latest, forms, subjects, atRisk, staff, enrol, sponsors, dq, deadlines, attention };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nc.registers.data, nc.classes.data, nc.learners.data, board, nc.configs.data, nc.holidays.data, nc.rowsThis.data, nc.rowsLast.data, nc.teachers.data, nc.slots.data, nc.sponsorList, nc.monitor.deadlines, nc.monitor.teacherProgress, nc.monitor.isLoading, nc.sms.data, nc.codes.data, now, schoolDay, nc.term.label, nc.term.startDate.getTime(), nc.term.endDate.getTime()]);

  const openDeadline = d.deadlines.find(x => x.total > 0 && x.done < x.total) ?? null;
  const brief = dailyBrief({ schoolName: SCHOOL, date: now, termLabel: nc.term.label, week: d.timeline.closed ? null : d.timeline.week, attendance: d.att, attention: d.attention, latest: d.latest });
  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(brief);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };

  // ---------- columns ----------
  const today = (
    <div className={ROW_OF_3}>
      <Panel title="Attendance today" icon={<HeartPulse size={16} />} to="/dashboard/admin/attendance-overview" loading={nc.registers.isLoading || nc.classes.isLoading} error={nc.registers.error}>
        {!schoolDay && board ? (
          <p className="text-sm text-slate-600">{board.holiday ? `No school today — ${board.holiday.name}.` : 'No school today.'}</p>
        ) : d.att && d.att.total > 0 ? (
          <div className="space-y-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[40px] font-bold leading-none tracking-tight tabular-nums text-slate-900">{d.att.pct}%</p>
                <p className="mt-1.5 text-[13px] text-slate-600">{d.att.present} of {d.att.total} learners in school</p>
                <Change value={d.att.change} label="last week" />
              </div>
              <div className="w-44 shrink-0">
                <Sparkline points={attendanceByDay(regs, 10)} />
                <p className="text-right text-[11px] text-slate-400">last 10 school days</p>
              </div>
            </div>
            {d.att.lowest && <p className="text-xs text-slate-600">Lowest today: <strong>{d.att.lowest.className}</strong> at {d.att.lowest.pct}%</p>}
            <div>{d.att.byForm.map(f => <MeterRow key={f.form} label={f.form} value={f.pct} />)}</div>
          </div>
        ) : (
          <p className="text-sm text-slate-600">No daily registers taken yet today.</p>
        )}
        {d.att && schoolDay && (
          <div className="mt-3 border-t border-slate-100 pt-3">
            <MeterRow label="Registers" value={d.att.registersDue ? Math.round((d.att.registersTaken / d.att.registersDue) * 100) : null} right={`${d.att.registersTaken}/${d.att.registersDue}`} color="#334155" />
            {d.att.notTaken.length > 0 && <p className="mt-1 text-xs text-slate-500">Not yet: {d.att.notTaken.slice(0, 8).map(c => c.name).join(', ')}{d.att.notTaken.length > 8 ? '…' : ''}</p>}
          </div>
        )}
      </Panel>

      <Panel title="Lessons today" icon={<CalendarClock size={16} />} to="/dashboard/admin/timetable-live" toLabel="Who's teaching" loading={nc.board.isLoading} error={nc.board.error}>
        {!schoolDay ? (
          <p className="text-sm text-slate-600">No lessons today.</p>
        ) : !d.lessons || d.lessons.total === 0 ? (
          <p className="text-sm text-slate-600">No published timetable for today.</p>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5 min-[420px]:grid-cols-4 md:grid-cols-2 min-[1500px]:grid-cols-4">
              <Stat value={`${d.lessons.taken}/${d.lessons.started}`} label="registers" />
              <Stat value={d.lessons.inProgress} label="running, unmarked" tone={d.lessons.inProgress ? 'warn' : undefined} />
              <Stat value={d.lessons.missed} label="missed" tone={d.lessons.missed ? 'bad' : undefined} />
              <Stat value={d.lessons.uncoveredNow.length + d.lessons.uncoveredLater.length} label="no teacher" tone={d.lessons.uncoveredNow.length + d.lessons.uncoveredLater.length ? 'bad' : undefined} />
            </div>
            <div className="flex gap-1" role="list" aria-label="Lessons by period">
              {d.lessons.byPeriod.map(p => {
                const bad = p.missed + p.uncovered;
                const cls = p.isPast ? (bad ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800') : p.isNow ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500';
                return (
                  <div key={p.period} role="listitem" title={`${p.period} ${p.start}–${p.end}: ${p.taken}/${p.lessons} registers${p.missed ? `, ${p.missed} missed` : ''}${p.uncovered ? `, ${p.uncovered} with no teacher` : ''}`} className={cn('flex-1 rounded-lg px-1 py-2 text-center', cls)}>
                    <div className="text-[11px] font-bold">{p.period}</div>
                    <div className="text-[11px] tabular-nums">{p.isPast || p.isNow ? `${p.taken}/${p.lessons}` : p.lessons}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Panel>

      <Panel title="Staff" icon={<Users size={16} />} to="/dashboard/admin/teachers" loading={nc.teachers.isLoading || nc.slots.isLoading} error={nc.teachers.error || nc.slots.error}>
        {d.staff && (
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Fact label="Teachers" value={d.staff.teachers} />
            <Fact label="On leave" value={d.staff.onLeave.length} sub={d.staff.onLeave.slice(0, 3).join(', ')} tone={d.staff.onLeave.length ? 'warn' : undefined} />
            <Fact label="Covers running" value={d.staff.coversLive} sub="subjects taught by a cover / TP" />
            <Fact label="No teacher" value={d.staff.vacant.length} sub={d.staff.vacant.slice(0, 2).map(v => `${v.className} ${v.subject}`).join(', ')} tone={d.staff.vacant.length ? 'bad' : undefined} />
          </div>
        )}
      </Panel>
    </div>
  );

  const term = (
    <div className={ROW_OF_3}>
      <Panel title="Term" icon={<CalendarClock size={16} />} to="/dashboard/admin/exams" toLabel="Exam set-up" loading={nc.configs.isLoading}>
        <Timeline t={d.timeline} termLabel={nc.term.label} nextLabel={nc.next?.label} nextOpens={nc.next?.datesSet ? nc.next.startDate : null} />
      </Panel>

      <Panel title="Results entry" icon={<ClipboardCheck size={16} />} to="/dashboard/admin/results-monitor" toLabel="Monitor" loading={nc.monitor.isLoading} error={nc.monitor.error}>
        {d.deadlines.length === 0 ? (
          <p className="text-sm text-slate-600">No tests are set up for {nc.term.label}. <Link to="/dashboard/admin/exams" className="text-blue-700 underline">Set them up</Link>.</p>
        ) : (
          <ul className="space-y-5">
            {d.deadlines.map(x => {
              const p = x.total ? Math.round((x.done / x.total) * 100) : 0;
              return (
                <li key={x.exam}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-semibold text-slate-900">{EXAM_SHORT[x.exam]}</span>
                    <span className="text-xs tabular-nums text-slate-600">{x.done}/{x.total} · <strong className="text-slate-900">{p}%</strong></span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${p}%`, background: p === 100 ? '#10b981' : VIZ.s1 }} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 text-[13px]">
                    {p === 100 ? (
                      <span className="text-emerald-700">Complete</span>
                    ) : x.deadline ? (
                      <CountdownText deadline={x.deadline} label="Results" />
                    ) : (
                      <span className="text-slate-500">No deadline set</span>
                    )}
                    {x.teachersOverdue > 0 && <Link to="/dashboard/admin/results-monitor?status=overdue" className="text-rose-700 underline">{x.teachersOverdue} teachers overdue</Link>}
                    {!x.teachersOverdue && x.teachersBehind > 0 && p < 100 && x.deadline && <span className="text-slate-500">{x.teachersBehind} teachers not finished</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <PublishResultsPanel actor={user?.uid ? { uid: user.uid, name: user.fullName || 'Admin' } : null} />

      <Panel className="md:col-span-2 xl:col-span-3" title="Performance" icon={<BarChart3 size={16} />} to="/dashboard/admin/results-analysis" toLabel="Analysis" loading={nc.rowsThis.isLoading} error={nc.rowsThis.error}>
        <div className="grid gap-x-10 gap-y-7 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <p className="mb-2 text-[13px] text-slate-500">Pass rate (40% and above), {nc.term.label} beside {nc.prev.label}</p>
            <TrendChart trend={d.trend} />
            {d.latest && (
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <Stat value={d.latest.thisTerm.passRate !== null ? `${d.latest.thisTerm.passRate}%` : '—'} label={`pass, ${d.latest.label}`} />
                <Stat value={d.latest.thisTerm.qualityRate !== null ? `${d.latest.thisTerm.qualityRate}%` : '—'} label="quality (70%+)" />
                <Stat value={d.latest.thisTerm.mean !== null ? `${d.latest.thisTerm.mean}%` : '—'} label="average mark" />
              </div>
            )}
          </div>
          {(d.forms.length > 0 || d.subjects.length >= 2) && (
            <div className="min-w-0 space-y-7">
              {d.forms.length > 0 && (
                <div>
                  <h3 className={SMALL_HEAD}>By form · {d.latest?.label}</h3>
                  {d.forms.map(f => <MeterRow key={f.form} label={f.form} value={f.passRate} right={f.passRate !== null ? `${f.passRate}% pass` : '—'} />)}
                </div>
              )}
              {d.subjects.length >= 2 && (
                <div className="grid grid-cols-1 gap-x-8 gap-y-6 min-[420px]:grid-cols-2">
                  {([['Strongest', d.subjects.slice(0, 3), 'text-emerald-700'], ['Weakest', d.subjects.slice(-3).reverse(), 'text-red-700']] as const).map(([name, list, tone]) => (
                    <div key={name}>
                      <h3 className={SMALL_HEAD}>{name}</h3>
                      <ul className="divide-y divide-slate-100">
                        {list.map(x => <li key={x.subject} className="flex justify-between gap-3 py-2 text-sm text-slate-700"><span className="min-w-0 truncate">{x.subject}</span><span className={cn('font-semibold tabular-nums', tone)}>{x.mean}%</span></li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Panel>
    </div>
  );

  const school = (
    <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
      <Panel id="at-risk" title="Learners at risk" icon={<ShieldAlert size={16} />} to="/dashboard/admin/results-analysis" toLabel="Analysis" loading={nc.rowsThis.isLoading || nc.learners.isLoading}>
                {d.atRisk.length === 0 ? (
          <p className="text-sm text-emerald-700">No learner is at risk on these measures.</p>
        ) : (
          <>
            <div className="mb-3"><p className="text-[32px] font-bold leading-none tabular-nums text-slate-900">{d.atRisk.length}</p><p className="mt-1.5 text-[13px] text-slate-500">failing 3 or more subjects this term, or attendance below 80%</p></div>
            <ul className="divide-y divide-slate-100">
              {d.atRisk.slice(0, 6).map(l => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0"><span className="block truncate font-medium text-slate-900">{l.name}</span><span className="text-xs text-slate-500">{l.className}</span></span>
                  <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-1 text-right text-xs font-medium text-red-700">{l.reasons.join(' · ')}</span>
                </li>
              ))}
            </ul>
            {d.atRisk.length > 6 && <Link to="/dashboard/admin/results-analysis" className="mt-2 inline-flex h-9 items-center text-[13px] font-semibold text-blue-700 hover:underline">{d.atRisk.length - 6} more in Results Analysis</Link>}
          </>
        )}
      </Panel>

      <Panel title="Enrolment" icon={<School size={16} />} to="/dashboard/admin/classes" loading={nc.learners.isLoading} error={nc.learners.error}>
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-[32px] font-bold leading-none tabular-nums text-slate-900">{learners.length}</p>
            <p className="mt-1.5 text-[13px] text-slate-500">learners in {classes.filter(c => c.isActive !== false).length} classes</p>
          </div>
          <p className="text-right text-[13px] text-slate-500"><strong className="text-slate-900">{admittedSince(learners, nc.term.startDate)}</strong> admitted this term</p>
        </div>
        <EnrolmentBars rows={d.enrol} />
        {(() => {
          const boarders = learners.filter(l => l.boarding === 'boarder').length;
          const day = learners.filter(l => l.boarding === 'day').length;
          const notSet = learners.length - boarders - day;
          return (
            <Link to="/dashboard/admin/boarding" className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-[13px] text-slate-600 hover:text-slate-900">
              <span><strong className="tabular-nums text-slate-900">{boarders}</strong> boarders · <strong className="tabular-nums text-slate-900">{day}</strong> day scholars</span>
              {notSet > 0 && <span className="text-amber-700">{notSet} not set</span>}
            </Link>
          );
        })()}
        {d.sponsors.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <h3 className={SMALL_HEAD}>Sponsors</h3>
            <div className="flex flex-wrap gap-1.5">
              {d.sponsors.map(s => (
                <Link key={s.name} to="/dashboard/admin/guidance" className="rounded-full border border-slate-200 px-3 py-1 text-[13px] text-slate-700 transition hover:border-blue-300 hover:bg-blue-50">
                  {s.name} <strong className="tabular-nums">{s.count}</strong>
                </Link>
              ))}
            </div>
          </div>
        )}
      </Panel>

      <Panel title="Data quality" icon={<UserX size={16} />} loading={nc.learners.isLoading}>
        <ul className="-mx-2 divide-y divide-slate-100">
          {d.dq.map(q => (
            <li key={q.id}>
              <Link to={q.to} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-sm transition hover:bg-slate-50">
                <span className="min-w-0"><span className="block truncate font-medium text-slate-900">{q.label}</span><span className="mt-0.5 block text-[13px] text-slate-500">{q.why}</span></span>
                <span className={cn('flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full px-2 text-xs font-semibold tabular-nums', q.count ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700')}>{q.count ? q.count : <Check size={14} />}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Recent activity" icon={<Activity size={16} />} to="/dashboard/admin/audit-trail" toLabel="Audit trail" loading={nc.activity.isLoading} error={nc.activity.error}>
        {(nc.activity.data ?? []).length === 0 ? (
          <p className="text-sm text-slate-500">No recent changes.</p>
        ) : (
          <ol className="relative space-y-3.5 border-l border-slate-200 pl-4">
            {(nc.activity.data ?? []).slice(0, 8).map(a => (
              <li key={a.id} className="relative text-[13px]">
                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-blue-500 ring-4 ring-white" aria-hidden="true" />
                <p className="text-slate-800">{a.summary}</p>
                <p className="text-slate-400">{ago(a.at, now)}</p>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );

  const lessonsVital = d.lessons && schoolDay && d.lessons.total > 0;
  const uncovered = d.lessons ? d.lessons.uncoveredNow.length + d.lessons.uncoveredLater.length : 0;

  return (
    <DashboardLayout activeTab="dashboard">
      <div className="min-h-screen p-0 sm:p-1">
        {/* ===== Banner and ring charts, laid out as Catalyst AI's Home ===== */}
        {(() => {
          const resultsPct = openDeadline ? Math.round((openDeadline.done / openDeadline.total) * 100) : nc.monitor.summary.overallCompletion;
          const pct = d.att?.pct ?? null;
          const pass = d.latest?.thisTerm.passRate ?? null;
          const lastPass = d.latest?.lastTerm.passRate ?? null;
          return (
            <div>
              <HeroBand
                greeting={<span className="inline-flex flex-wrap items-center gap-2">
                  <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>
                  {greeting(now)}, {user?.fullName?.split(' ')[0] || 'Admin'} · Live
                </span>}
                question="What needs your attention"
                aside={<LiveClock />}
                tiles={[
                  { to: '/dashboard/admin/attendance-overview', icon: IconCalendarCheck, label: 'Attendance', sub: d.att ? `${d.att.registersTaken}/${d.att.registersDue} registers today` : 'Registers and timetable' },
                  { to: '/dashboard/admin/results-monitor', icon: IconChartBar, label: 'Results & SBA', sub: `${resultsPct}% of marks entered` },
                  { to: '/dashboard/admin/classes', icon: IconSchool, label: 'Admissions & Classes', sub: 'Classes and learners' },
                  { to: '/dashboard/admin/report-cards', icon: IconFileText, label: 'Report cards', sub: 'Print for a class' },
                ]}
                fab={{ onClick: () => navigate('/dashboard/admin/classes?action=create'), label: 'New class' }}
              />
              {/* Ring charts, drawing one after another. */}
              <section aria-label="At a glance" className="stagger grid grid-cols-3 gap-2.5 sm:gap-4">
                {pct === null
                  ? <RingStat tone="blue" value={0} max={100} center="—" label="Present today" hint={schoolDay ? 'Waiting for registers' : 'No school today'} to="/dashboard/admin/attendance-overview" loading={nc.registers.isLoading} />
                  : <RingStat tone="blue" value={pct} max={100} center={pct} suffix="%" label="Present today" to="/dashboard/admin/attendance-overview" loading={nc.registers.isLoading}
                      hint={d.att?.change !== null && d.att?.change !== undefined ? `${d.att.change >= 0 ? '▲ +' : '▼ '}${d.att.change} vs last week` : 'Learners in today'} />}
                <RingStat tone="ink" value={resultsPct} max={100} center={resultsPct} suffix="%" delay={150} loading={nc.monitor.isLoading}
                  label={openDeadline ? `${EXAM_SHORT[openDeadline.exam]} results entered` : 'Results entered'}
                  hint={openDeadline?.deadline ? <CountdownText deadline={openDeadline.deadline} /> : openDeadline ? 'No deadline set' : 'All marks entered'}
                  to={openDeadline?.overdue ? '/dashboard/admin/results-monitor?status=overdue' : '/dashboard/admin/results-monitor'} />
                {pass === null
                  ? <RingStat tone="sky" value={0} max={100} center="—" label="Pass rate" hint="No marks yet" to="/dashboard/admin/results-analysis" delay={300} loading={nc.rowsThis.isLoading} />
                  : <RingStat tone="sky" value={pass} max={100} center={pass} suffix="%" delay={300} loading={nc.rowsThis.isLoading} to="/dashboard/admin/results-analysis"
                      label={d.latest ? `Pass rate · ${d.latest.label}` : 'Pass rate'}
                      hint={lastPass !== null ? `${pass - lastPass >= 0 ? '▲ +' : '▼ '}${pass - lastPass} vs ${nc.prev.label}` : 'Marks of 40% and above'} />}
              </section>
            </div>
          );
        })()}

        {/* ===== The day's line and actions (as Catalyst AI's call-out card) ===== */}
        <section className="rise mt-6 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><IconCalendarTime size={22} stroke={1.8} /></span>
            <div className="min-w-0 text-sm">
              <p className="font-semibold text-gray-900">
                {d.timeline.closed
                  ? <>{nc.term.label} · schools closed · {nc.next?.datesSet ? `${nc.next.label} opens ${nc.next.startDate.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}` : <Link to="/dashboard/admin/settings" className="underline">set {nc.next?.label ?? 'the next term'}&rsquo;s opening date</Link>}</>
                  : <>{nc.term.label} · week {d.timeline.week} · {d.timeline.daysLeft} days to the end of term</>}
                {board?.holiday ? ` · ${board.holiday.name}` : board && board.dayOfWeek === null ? ' · weekend' : ''}
              </p>
              <p className="mt-0.5 text-gray-500">
                Lessons today: {lessonsVital ? `${d.lessons!.taken}/${d.lessons!.started} registers taken${uncovered ? ` · ${uncovered} with no teacher` : d.lessons!.missed ? ` · ${d.lessons!.missed} missed` : ''}` : schoolDay ? 'no timetable' : 'none'}
                {' '}· updated {ago(nc.updatedAt, now)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button type="button" onClick={() => setShowAnnouncement(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 font-medium text-gray-800 transition hover:border-gray-300 hover:bg-gray-50"><Megaphone size={14} /> Announce</button>
            <button type="button" onClick={copyBrief} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 font-medium text-gray-800 transition hover:border-gray-300 hover:bg-gray-50">{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Brief copied' : 'Copy daily brief'}</button>
            <a href={`https://wa.me/?text=${encodeURIComponent(brief)}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 font-medium text-white transition hover:bg-emerald-500"><MessageCircle size={14} /> Brief on WhatsApp</a>
            <div className="inline-flex rounded-lg bg-gray-100 p-0.5" role="group" aria-label="Dashboard focus">
              {(['head', 'ops'] as Focus[]).map(f => (
                <button key={f} type="button" aria-pressed={focus === f} onClick={() => chooseFocus(f)} className={cn('h-8 rounded-md px-2.5 font-medium transition', focus === f ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-600 hover:text-gray-900')}>
                  {f === 'head' ? 'Head teacher' : 'Operations'}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => nc.refresh()} aria-label="Refresh" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50">
              <RefreshCw size={14} className={nc.isFetching ? 'animate-spin' : ''} />
            </button>
          </div>
        </section>

        {/* ===== Needs attention ===== */}
        <div className="mt-4">
          <AttentionStrip items={d.attention} loading={nc.registers.isLoading || nc.board.isLoading || nc.monitor.isLoading} />
        </div>

        {/* ===== The three groups; the focus chosen above decides which of the first two leads ===== */}
        <div className="mt-8 flex flex-col gap-8 sm:mt-10 sm:gap-10">
          <Group title="Today" className={focus === 'ops' ? 'order-1' : 'order-2'}>{today}</Group>
          <Group title="This term" className={focus === 'ops' ? 'order-2' : 'order-1'}>{term}</Group>
          <Group title="Learners and school" className="order-3">{school}</Group>
        </div>

        <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
          <GraduationCap size={12} /> Lessons refresh every minute, registers every 2 minutes, results every 3 minutes.
        </p>
      </div>

      <AnnouncementModal
        isOpen={showAnnouncement}
        onClose={() => setShowAnnouncement(false)}
        senderName={user?.fullName || 'Admin'}
        senderUid={user?.uid || ''}
        onSuccess={summary => {
          console.log('Announcement sent:', summary);
        }}
      />
    </DashboardLayout>
  );
}

/** Three cards side by side on wide screens; on tablets the first takes the whole row, so there is never a gap. */
const ROW_OF_3 = 'grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3 md:max-xl:[&>*:first-child]:col-span-2';
const SMALL_HEAD = 'mb-2 text-[13px] font-semibold text-slate-900';

function Group({ title, className, children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <h2 className="mb-3 text-lg font-bold tracking-tight text-gray-900 sm:mb-4 sm:text-xl">{title}</h2>
      {children}
    </div>
  );
}

function Stat({ value, label, tone }: { value: React.ReactNode; label: string; tone?: 'warn' | 'bad' }) {
  return (
    <div className="rounded-xl bg-slate-50 px-2 py-3 text-center">
      <div className={cn('text-xl font-bold leading-none tabular-nums', tone === 'bad' ? 'text-rose-700' : tone === 'warn' ? 'text-amber-700' : 'text-slate-900')}>{value}</div>
      <div className="mt-1.5 text-xs leading-tight text-slate-500">{label}</div>
    </div>
  );
}

function Fact({ label, value, sub, tone }: { label: string; value: number; sub?: string; tone?: 'warn' | 'bad' }) {
  return (
    <div className="min-w-0 rounded-xl bg-slate-50 px-3.5 py-3">
      <p className={cn('text-2xl font-bold leading-none tabular-nums', tone === 'bad' ? 'text-rose-700' : tone === 'warn' ? 'text-amber-700' : 'text-slate-900')}>{value}</p>
      <p className="mt-1.5 text-[13px] font-medium text-slate-600">{label}</p>
      {sub && <p className="mt-0.5 truncate text-xs text-slate-500" title={sub}>{sub}</p>}
    </div>
  );
}
