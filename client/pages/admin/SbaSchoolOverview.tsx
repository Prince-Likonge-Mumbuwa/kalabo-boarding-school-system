// @/pages/admin/SbaSchoolOverview.tsx
// Admin school-wide SBA overview — ECSEOL 2026

import { DashboardLayout } from '@/components/DashboardLayout';
import { Btn, Card, CardHead, Empty, Meter, Page, PageHead, PageSkeleton, PickList, plural, Segmented, StatCard, StatRow, table } from '@/components/admin/kit';
import { useState, useMemo, useCallback } from 'react';
import {
  Download,
  AlertCircle,
  CheckCircle,
  Users,
  GraduationCap,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import { useSbaSchoolOverview } from '@/hooks/useSba';

// ==================== HELPERS ====================

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 6 }, (_, i) => CURRENT_YEAR + i);

interface ToastState {
  id: number;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

// ==================== LEVEL BAR ====================

function LevelBar({ distribution }: { distribution: Record<number, number> }) {
  const total = Object.values(distribution).reduce((a, b) => a + b, 0);
  if (total === 0) {
    return (
      <div className="text-xs text-slate-400 italic">No entries yet</div>
    );
  }

  const colors: Record<number, string> = {
    1: 'bg-emerald-600',
    2: 'bg-blue-600',
    3: 'bg-blue-400',
    4: 'bg-amber-400',
    5: 'bg-red-500',
  };
  const labels: Record<number, string> = {
    1: 'Outstanding',
    2: 'Advanced',
    3: 'Basic',
    4: 'Satisfactory',
    5: 'Unsatisfactory',
  };

  return (
    <div>
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full bg-slate-100">
        {[1, 2, 3, 4, 5].map(level => {
          const count = distribution[level] || 0;
          if (count === 0) return null;
          const pct = (count / total) * 100;
          return (
            <div
              key={level}
              className={colors[level]}
              style={{ width: `${pct}%` }}
              title={`${labels[level]}: ${count}`}
            />
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-slate-600">
        {[1, 2, 3, 4, 5].map(level => {
          const count = distribution[level] || 0;
          if (count === 0) return null;
          return (
            <span key={level} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-sm ${colors[level]}`} />
              {labels[level]}: <strong className="text-slate-700">{count}</strong>
            </span>
          );
        })}
      </div>
    </div>
  );
}

// ==================== PROGRESS BAR ====================

function ProgressBar({ pct }: { pct: number }) {
  return (
    <div className="flex items-center gap-3">
      <Meter value={pct} tone={pct >= 90 ? 'green' : pct >= 60 ? 'blue' : pct >= 30 ? 'amber' : 'red'} className="flex-1" />
      <span className="w-10 text-right text-[13px] font-semibold tabular-nums text-slate-900">{pct}%</span>
    </div>
  );
}

// ==================== TOAST ====================

function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastState[];
  onDismiss: (id: number) => void;
}) {
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => {
        const bg = {
          success: 'bg-green-600',
          warning: 'bg-yellow-600',
          info: 'bg-blue-600',
          error: 'bg-red-600',
        }[t.type];
        setTimeout(() => onDismiss(t.id), 3500);

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-white text-sm font-medium max-w-xs ${bg}`}
          >
            <span className="flex-1">{t.message}</span>
            <button onClick={() => onDismiss(t.id)} className="text-white/70 hover:text-white">
              &times;
            </button>
          </div>
        );
      })}
    </div>
  );
}

// ==================== MAIN PAGE ====================

export default function SbaSchoolOverview() {
  const [examYear, setExamYear] = useState(CURRENT_YEAR + 1); // Most SBA tracked for next year's cohort
  const [activeTab, setActiveTab] = useState<'classes' | 'subjects'>('classes');
  const [toasts, setToasts] = useState<ToastState[]>([]);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const { data: overview, isLoading, isFetching, isError, error, refetch } =
    useSbaSchoolOverview(examYear);

  const showToast = useCallback((type: ToastState['type'], message: string) => {
    setToasts(prev => [...prev, { id: Date.now(), type, message }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Flatten subjects across classes for the "Subjects" tab
  const allSubjects = useMemo(() => {
    // We only have per-class data from the school overview hook.
    // For the subjects tab, we'll use the zero-entries list + per-class summaries.
    if (!overview) return [];
    return overview.subjectsWithZeroEntries.map(s => ({
      className: s.className,
      subjectName: s.subjectName,
      teacherName: s.teacherName,
      status: 'zero' as const,
    }));
  }, [overview]);

  const handleDownloadPdf = useCallback(async () => {
    if (!overview) return;
    setGeneratingPdf(true);
    try {
      const { generateSbaSchoolOverviewPDF } = await import('@/services/pdf/sbaOverviewPDF');
      await generateSbaSchoolOverviewPDF({ overview });
      showToast('success', 'School overview PDF generated');
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to generate PDF');
    } finally {
      setGeneratingPdf(false);
    }
  }, [overview, showToast]);

  // ==================== RENDER ====================

  return (
    <DashboardLayout activeTab="sba-overview">
      <Page>
        <PageHead title="SBA School Overview" about="School-Based Assessment marks by exam year, the year learners sit the final examination. Separate from term tests.">
          <PickList label="Exam year" className="w-36" value={examYear} onChange={e => setExamYear(parseInt(e.target.value, 10))}>
            {YEAR_OPTIONS.map(y => <option key={y} value={y}>Exam {y}</option>)}
          </PickList>
          <Btn className="h-11 w-11 px-0" title="Refresh" aria-label="Refresh" onClick={() => refetch()} disabled={isFetching}><RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} /></Btn>
          <Btn tone="primary" className="h-11" onClick={handleDownloadPdf} busy={generatingPdf} disabled={!overview}>{!generatingPdf && <Download size={16} />} Download PDF</Btn>
        </PageHead>

        {isLoading && <PageSkeleton />}
        {isError && !isLoading && (
          <Card><Empty icon={<AlertCircle size={22} />} title="The SBA overview could not be loaded" action={<Btn tone="primary" onClick={() => refetch()}>Try again</Btn>}>{(error as any)?.message || 'Please try again.'}</Empty></Card>
        )}
        {overview && !isLoading && overview.totalClasses === 0 && (
          <Card><Empty icon={<GraduationCap size={22} />} title="No Form classes for this exam year">SBA is only for Form classes. Create the classes and assign subject teachers to start.</Empty></Card>
        )}

        {overview && !isLoading && overview.totalClasses > 0 && (
          <>
            <StatRow className="sm:grid-cols-4">
              <StatCard label="Complete" value={`${overview.overallPercentComplete}%`} hint={`${overview.totalSbaRecords.toLocaleString()} records entered`} icon={<TrendingUp size={18} />} />
              <StatCard label="Average SBA mark" value={overview.avgSbaRawPercentage >= 0 ? `${overview.avgSbaRawPercentage}%` : '—'} hint="Of the marks entered" tone="green" icon={<CheckCircle size={18} />} />
              <StatCard label="Learners" value={overview.totalStudents} hint={plural(overview.totalClasses, 'class', 'classes')} icon={<Users size={18} />} />
              <StatCard label="Subjects not started" value={overview.subjectsWithZeroEntries.length} hint={overview.subjectsWithZeroEntries.length ? 'Tap to see them' : 'All have marks'} tone={overview.subjectsWithZeroEntries.length ? 'red' : 'green'} icon={<AlertCircle size={18} />} active={activeTab === 'subjects'} onClick={() => setActiveTab(activeTab === 'subjects' ? 'classes' : 'subjects')} />
            </StatRow>

            <Card>
              <CardHead title="Competency levels so far" hint="From SBA marks only. The final grade also counts the examination." />
              <div className="px-4 pb-6 sm:px-6"><LevelBar distribution={overview.levelDistribution} /></div>
            </Card>

            <Card className="overflow-hidden">
              <div className="p-4 sm:px-6">
                <Segmented<'classes' | 'subjects'> label="Show" value={activeTab} onChange={setActiveTab} options={[{ value: 'classes', label: 'By class', count: overview.perClass.length }, { value: 'subjects', label: 'Not started', count: allSubjects.length }]} />
              </div>
              {activeTab === 'classes' ? (
                <div className={table.wrap}>
                  <table className={table.table}>
                    <thead className={table.head}><tr>
                      <th className={table.th}>Class</th><th className={`${table.th} w-[38%]`}>Complete</th><th className={`${table.th} hidden text-right sm:table-cell`}>Subjects finished</th><th className={`${table.th} hidden text-right sm:table-cell`}>Learners</th><th className={`${table.th} text-right`}>Average</th>
                    </tr></thead>
                    <tbody className={table.body}>
                      {overview.perClass.map(c => (
                        <tr key={c.classId} className={table.row}>
                          <td className={`${table.td} whitespace-nowrap font-semibold text-slate-900`}>{c.className}</td>
                          <td className={table.td}><ProgressBar pct={c.overallPercentComplete} /></td>
                          <td className={`${table.td} hidden text-right tabular-nums sm:table-cell`}>{c.subjectsComplete} of {c.subjectsTracked}</td>
                          <td className={`${table.td} hidden text-right tabular-nums sm:table-cell`}>{c.totalStudents}</td>
                          <td className={`${table.td} text-right font-semibold tabular-nums text-slate-900`}>{c.avgSbaRawPercentage >= 0 ? `${c.avgSbaRawPercentage}%` : <span className="font-normal text-slate-400">—</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : allSubjects.length === 0 ? (
                <div className="border-t border-slate-100"><Empty icon={<CheckCircle size={22} />} title="Every subject has marks" /></div>
              ) : (
                <div className={table.wrap}>
                  <table className={table.table}>
                    <thead className={table.head}><tr><th className={table.th}>Subject</th><th className={table.th}>Class</th><th className={table.th}>Teacher</th></tr></thead>
                    <tbody className={table.body}>
                      {allSubjects.map(s => (
                        <tr key={`${s.className}-${s.subjectName}`} className={table.row}>
                          <td className={`${table.td} font-semibold text-slate-900`}>{s.subjectName}</td>
                          <td className={`${table.td} whitespace-nowrap`}>{s.className}</td>
                          <td className={table.td}>{s.teacherName || <span className="text-amber-700">No teacher</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        )}
      </Page>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </DashboardLayout>
  );
}