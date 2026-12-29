// @/pages/admin/ResultsEntryMonitor.tsx
import { DashboardLayout } from '@/components/DashboardLayout';
import { Btn, Card, CardHead, Empty, Initials, Meter, Page, PageHead, PageSkeleton, PickList, plural, SearchBox, Segmented, StatCard, StatRow, Tag, type Tone } from '@/components/admin/kit';
import React, { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle,
  ChevronDown,
  Clock,
  PieChart,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { useResultsEntryMonitor } from '@/hooks/useResultsEntryMonitor';
import type { ExamType, TeacherProgress } from '@/hooks/useResultsEntryMonitor';
import {
  getCurrentAcademicTerm,
  formatTermLabel,
  isCurrentTerm,
} from '@/utils/academicTerm';
import type { TermName } from '@/types/exam';
import { DEADLINE_BADGE, deadlineStatus, formatDay } from '@/services/resultsDeadlines';

const EXAM_LABELS: Record<ExamType, string> = {
  week4: 'Week 4',
  week8: 'Week 8',
  endOfTerm: 'End of Term',
};

const TERM_OPTIONS: TermName[] = ['Term 1', 'Term 2', 'Term 3'];

export default function ResultsEntryMonitor() {
  // Year is auto-detected from the current academic calendar.
  const autoTerm = getCurrentAcademicTerm();

  // The admin can override the term. Default is the current academic term,
  // but they can look at any term in the current academic year.
  const [selectedTerm, setSelectedTerm] = useState<TermName>(autoTerm.term);

  const [expandedTeacherId, setExpandedTeacherId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [examFilter, setExamFilter] = useState<ExamType | 'all'>('all');
  // The dashboard links here pre-filtered, e.g. ?status=overdue.
  const [params] = useSearchParams();
  const STATUSES = ['all', 'complete', 'on-track', 'behind', 'critical', 'overdue'] as const;
  const [statusFilter, setStatusFilter] = useState<(typeof STATUSES)[number]>(() => {
    const s = params.get('status');
    return (STATUSES as readonly string[]).includes(s ?? '') ? (s as (typeof STATUSES)[number]) : 'all';
  });

  // The hook receives the selected term. The year stays at the auto-detected
  // value; changing term re-runs the query against Firestore for that term.
  const {
    teacherProgress,
    summary,
    activeExamTypes,
    deadlines,
    isLoading,
    isFetching,
    isError,
    error,
    term,
    year,
    termLabel,
    isCurrentTerm: isTermCurrent,
    refetch,
    failedClasses,
    vacantSubjects,
  } = useResultsEntryMonitor({
    term: selectedTerm,
    year: autoTerm.year,
  });

  const filtered = useMemo(() => {
    let rows = teacherProgress;

    if (statusFilter === 'overdue') {
      rows = rows.filter(t => (t.overdueCount ?? 0) > 0);
    } else if (statusFilter !== 'all') {
      rows = rows.filter(t => t.status === statusFilter);
    }

    if (examFilter !== 'all') {
      rows = rows.filter(t =>
        t.missingEntries.some(e => e.examType === examFilter)
      );
    }

    const q = search.trim().toLowerCase();
    if (q) {
      rows = rows.filter(t =>
        t.teacherName?.toLowerCase().includes(q) ||
        t.teacherEmail?.toLowerCase().includes(q) ||
        t.teachingAssignments.some(
          a =>
            a.className?.toLowerCase().includes(q) ||
            a.subjectName?.toLowerCase().includes(q)
        )
      );
    }

    return rows;
  }, [teacherProgress, statusFilter, examFilter, search]);

  // ── Header (shared across loading/error/empty/loaded states) ────────────
  const header = (
    <PageHead title="Results Entry Monitor" about={<span className="inline-flex flex-wrap items-center gap-2"><strong className="font-semibold text-slate-900">{termLabel}</strong>{isTermCurrent && <Tag tone="green">This term</Tag>} Who has entered which marks, by teacher, class and subject.</span>}>
      <PickList
        label="Term"
        className="w-40"
        value={selectedTerm}
        onChange={e => {
          setSelectedTerm(e.target.value as TermName);
          // Close the open teacher, so old entries never sit under a new heading.
          setExpandedTeacherId(null);
        }}
      >
        {TERM_OPTIONS.map(t => <option key={t} value={t}>{formatTermLabel(t, autoTerm.year)}</option>)}
      </PickList>
      <Link to="/dashboard/admin/results-data-check" className="inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50">Data check</Link>
      <Btn className="h-11" onClick={() => refetch()} disabled={isFetching}><RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} /> Refresh</Btn>
    </PageHead>
  );
  const frame = (content: React.ReactNode) => <DashboardLayout activeTab="results-monitor"><Page>{header}{content}</Page></DashboardLayout>;

  if (isLoading) return frame(<PageSkeleton />);
  if (isError)
    return frame(
      <Card>
        <Empty icon={<AlertCircle size={22} />} title="The monitor could not be loaded" action={<Btn tone="primary" onClick={() => refetch()}>Try again</Btn>}>{error?.message || 'Unexpected error'}</Empty>
      </Card>
    );
  if (activeExamTypes.length === 0)
    return frame(
      <Card>
        <Empty icon={<Clock size={22} />} title={`No exams configured for ${termLabel}`} action={<Link to="/dashboard/admin/exams" className="inline-flex h-10 items-center rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700">Open Exam Management</Link>}>Set up this term's tests first.</Empty>
      </Card>
    );

  const toggleStatus = (s: (typeof STATUSES)[number]) => setStatusFilter(statusFilter === s ? 'all' : s);
  return frame(
    <>
      {/* The numbers; tap one to see only those teachers */}
      <StatRow className="lg:grid-cols-5 xl:grid-cols-none">
        <StatCard label="Marks entered" value={`${summary.overallCompletion}%`} hint={plural(summary.totalTeachers, 'teacher')} active={statusFilter === 'all'} onClick={() => setStatusFilter('all')} icon={<PieChart size={18} />} />
        <StatCard label="Complete" value={summary.teachersComplete} tone="green" active={statusFilter === 'complete'} onClick={() => toggleStatus('complete')} icon={<CheckCircle size={18} />} />
        <StatCard label="On track" value={summary.teachersOnTrack} active={statusFilter === 'on-track'} onClick={() => toggleStatus('on-track')} icon={<TrendingUp size={18} />} />
        <StatCard label="Behind" value={summary.teachersBehind} tone="amber" active={statusFilter === 'behind'} onClick={() => toggleStatus('behind')} icon={<Clock size={18} />} />
        <StatCard label="Critical" value={summary.teachersCritical} tone="red" active={statusFilter === 'critical'} onClick={() => toggleStatus('critical')} icon={<AlertCircle size={18} />} />
      </StatRow>

      {/* Each test of the term: how much is in, and when it is due (set in Exam Management) */}
      <section aria-label="Results deadlines">
        <Card className="overflow-hidden">
          <CardHead title="Results deadlines" right={<Link to="/dashboard/admin/exams" className="text-[13px] font-semibold text-blue-700 hover:underline">Change deadlines</Link>} />
          <div className="grid divide-y divide-slate-100 border-t border-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {deadlines.map(d => {
              const pct = d.total ? Math.round((d.done / d.total) * 100) : 0;
              return (
                <div key={d.examType} className="px-4 py-4 sm:px-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{EXAM_LABELS[d.examType]}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${DEADLINE_BADGE[d.status.tone]}`}>{d.status.label}</span>
                  </div>
                  <Meter value={pct} tone={pct === 100 ? 'green' : 'blue'} className="mt-3" />
                  <p className="mt-2 text-[13px] text-slate-500">{d.done.toLocaleString()} of {d.total.toLocaleString()} entered · {d.deadline ? `due ${formatDay(d.deadline, { weekday: 'short', day: 'numeric', month: 'short' })}` : 'no deadline'}</p>
                  {d.teachersOverdue > 0 && <button type="button" onClick={() => { setStatusFilter('overdue'); setExamFilter(d.examType); }} className="mt-1 text-[13px] font-semibold text-red-700 hover:underline">{plural(d.teachersOverdue, 'teacher')} overdue</button>}
                </div>
              );
            })}
          </div>
        </Card>
      </section>

      {/* Classes that failed to load — never shown as 0% or 100% */}
      {failedClasses.length > 0 && (
        <div className="rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-800">
          <p className="flex items-center gap-2 font-semibold"><AlertCircle size={17} /> Some classes could not be loaded, so their teachers' numbers are incomplete</p>
          <ul className="mt-2 list-disc space-y-0.5 pl-7 text-[13px]">{failedClasses.map(f => <li key={f.classId}>{f.className}: {f.error}</li>)}</ul>
        </div>
      )}

      {/* Subjects with marks but no teacher assigned */}
      {vacantSubjects.length > 0 && (
        <div className="rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <p className="font-semibold">Subjects with marks but no teacher</p>
          <p className="mt-0.5 text-[13px]">They still appear on report cards. Assign a teacher in Teacher Management so the missing marks can be entered.</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">{vacantSubjects.map(v => <span key={`${v.classId}-${v.subjectId}`} className="rounded-full bg-white px-3 py-1 text-[13px]">{v.className} · {v.subjectName} · {v.progress.completionPercentage}% entered</span>)}</div>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 p-4 sm:px-6 lg:flex-row lg:items-center">
          <SearchBox value={search} onChange={setSearch} placeholder="Teacher, class or subject" className="lg:w-72" />
          <Segmented<ExamType | 'all'> label="Missing marks for" value={examFilter} onChange={setExamFilter} options={[{ value: 'all', label: 'All tests' }, ...activeExamTypes.map(t => ({ value: t, label: EXAM_LABELS[t] }))]} />
          <PickList label="Status" className="lg:ml-auto lg:w-44" value={statusFilter} onChange={e => setStatusFilter(e.target.value as (typeof STATUSES)[number])}>
            <option value="all">Any status</option>
            <option value="complete">Complete</option>
            <option value="on-track">On track</option>
            <option value="behind">Behind</option>
            <option value="critical">Critical</option>
            <option value="overdue">Overdue</option>
          </PickList>
        </div>
        {filtered.length === 0 ? (
          <div className="border-t border-slate-100"><Empty icon={<CheckCircle size={22} />} title="No teacher matches" action={<Btn onClick={() => { setSearch(''); setExamFilter('all'); setStatusFilter('all'); }}>Show all teachers</Btn>} /></div>
        ) : (
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {filtered.map(t => <TeacherRow key={t.teacherId} teacher={t} expanded={expandedTeacherId === t.teacherId} onToggle={() => setExpandedTeacherId(prev => (prev === t.teacherId ? null : t.teacherId))} />)}
          </ul>
        )}
      </Card>
    </>
  );
}

// ── One teacher: a line that opens to what is missing ───────────────────────

const STATUS: Record<TeacherProgress['status'], { label: string; tag: 'green' | 'gray' | 'amber' | 'red'; bar: Tone }> = {
  complete: { label: 'Complete', tag: 'green', bar: 'green' },
  'on-track': { label: 'On track', tag: 'gray', bar: 'blue' },
  behind: { label: 'Behind', tag: 'amber', bar: 'amber' },
  critical: { label: 'Critical', tag: 'red', bar: 'red' },
};

function TeacherRow({ teacher, expanded, onToggle }: { teacher: TeacherProgress; expanded: boolean; onToggle: () => void }) {
  const state = STATUS[teacher.status];
  return (
    <li>
      <button type="button" onClick={onToggle} aria-expanded={expanded} className="flex w-full items-center gap-4 px-4 py-3.5 text-left transition hover:bg-slate-50 sm:px-6">
        <Initials name={teacher.teacherName || '?'} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-semibold text-slate-900">{teacher.teacherName}</span>
            <Tag tone={state.tag}>{state.label}</Tag>
            {(teacher.overdueCount ?? 0) > 0 && <Tag tone="red">{teacher.overdueCount} overdue</Tag>}
            {teacher.teachingAssignments.some(a => a.isDelegate) && <Tag>Covering</Tag>}
            {teacher.teachingAssignments.length === 0 && teacher.formTeacherClasses.length > 0 && <Tag>Form teacher only</Tag>}
          </span>
          <span className="mt-0.5 block text-[13px] text-slate-500">{teacher.completedCount} of {teacher.totalRequired} marks{teacher.missingCount > 0 && `, ${teacher.missingCount} missing`}</span>
          <Meter value={teacher.completionPercentage} tone={state.bar} className="mt-2 sm:hidden" />
        </span>
        <Meter value={teacher.completionPercentage} tone={state.bar} className="hidden w-40 shrink-0 sm:block" />
        <span className="w-11 shrink-0 text-right text-sm font-semibold tabular-nums text-slate-900">{teacher.completionPercentage}%</span>
        <ChevronDown size={18} className={`shrink-0 text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </button>

      {expanded && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-6 sm:pl-[80px]">
          {teacher.missingEntries.length > 0 ? (
            <>
              <h4 className="mb-2.5 text-[13px] font-semibold text-slate-900">Missing marks</h4>
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
                {teacher.missingEntries.map((m, i) => {
                  const due = m.deadline ? deadlineStatus(m.deadline) : null;
                  return (
                    <li key={i} className="flex items-start justify-between gap-4 px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">{m.className} · {m.subjectName}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-500">
                          {m.examName}{m.totalMarks != null && `, ${m.totalMarks} marks`}
                          {m.deadline ? `, due ${formatDay(m.deadline, { day: 'numeric', month: 'short', year: 'numeric' })}` : m.configuredDate ? `, test on ${new Date(m.configuredDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
                          {due && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${DEADLINE_BADGE[due.tone]}`}>{due.label}</span>}
                        </p>
                        {m.missingStudentNames?.length > 0 && <p className="mt-1 text-[13px] leading-snug text-slate-500">{m.missingStudentNames.slice(0, 8).join(', ')}{m.missingStudentNames.length > 8 && ` and ${m.missingStudentNames.length - 8} more`}</p>}
                      </div>
                      <p className="shrink-0 text-right text-[13px] text-slate-500"><span className="block text-sm font-semibold tabular-nums text-amber-800">{m.missingStudentCount} of {m.totalStudentCount}</span>missing</p>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="flex items-center gap-2 text-sm font-medium text-emerald-700"><CheckCircle size={17} /> Every mark is entered.</p>
          )}
          {teacher.formTeacherClasses.length > 0 && <p className="mt-3 text-[13px] text-slate-500">Form teacher of {plural(teacher.formTeacherClasses.length, 'class', 'classes')}.</p>}
        </div>
      )}
    </li>
  );
}
