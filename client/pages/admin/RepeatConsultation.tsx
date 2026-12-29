// @/pages/admin/RepeatConsultation.tsx — Admin → Repeat Consultation
// (/dashboard/admin/repeat-consultation).
//
// Between publishing the Term 3 results and running the year transition:
// learners who failed more than five subjects are flagged, their parents are
// consulted (SMS, office, Parent Portal), every learner gets an outcome
// (repeats / promoted / transferring out), and the consultation is concluded.
// Year Transition will not run for a year until this is concluded.
//
// The work is done in components/repeat/RepeatConsultationWorkspace.tsx.
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from '@/components/icons';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useAuth } from '@/hooks/useAuth';
import { RepeatConsultationWorkspace } from '@/components/repeat/RepeatConsultationWorkspace';
import { getSchoolYear } from '@/services/promotionService';
import { isTermReleased } from '@/services/resultsPublication';

export default function RepeatConsultation() {
  const { user } = useAuth();
  const schoolYear = useQuery({ queryKey: ['schoolYear'], queryFn: getSchoolYear, staleTime: 5 * 60_000 });
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => { if (year === null && schoolYear.data) setYear(schoolYear.data); }, [schoolYear.data, year]);

  const published = useQuery({
    queryKey: ['resultsReleased', 'Term 3', year],
    queryFn: () => isTermReleased('Term 3', year!),
    enabled: year !== null,
  });

  return (
    <DashboardLayout activeTab="repeat-consultation">
      <div className="mx-auto w-full max-w-[1360px] space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-gray-900 sm:text-[28px]">Repeat consultation</h1>
            <p className="mt-1 max-w-3xl text-sm text-slate-600 sm:text-[15px]">
              After the Term 3 results are published: see which learners should repeat and why, consult their parents,
              and record what was agreed. Year Transition uses these outcomes and runs only once the consultation is concluded.
            </p>
          </div>
          {year !== null && (
            <label className="text-sm text-slate-700">
              Year{' '}
              <select aria-label="Year" value={year} onChange={e => setYear(Number(e.target.value))} className="ml-1 rounded-xl border border-slate-200 px-2 py-1.5">
                {[year + 1, year, year - 1, year - 2].filter((y, i, a) => a.indexOf(y) === i).sort((a, b) => b - a).map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
          )}
        </div>

        <ol className="grid gap-2 text-xs text-slate-600 sm:grid-cols-4">
          {['Term 3 results published', 'Learners flagged, parents told (SMS, list)', 'Answers and outcomes recorded', 'Concluded → Year Transition'].map((t, i) => (
            <li key={t} className="rounded-lg border border-slate-200 bg-white px-3 py-2"><b className="text-gray-900">{i + 1}.</b> {t}</li>
          ))}
        </ol>

        {year === null || published.isLoading ? (
          <p className="flex items-center gap-2 text-sm text-slate-600"><Loader2 size={16} className="animate-spin" /> Loading…</p>
        ) : (
          <RepeatConsultationWorkspace
            key={year}
            year={year}
            termPublished={published.data === true}
            user={{ uid: user?.uid ?? '', name: user?.fullName || 'Admin' }}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
