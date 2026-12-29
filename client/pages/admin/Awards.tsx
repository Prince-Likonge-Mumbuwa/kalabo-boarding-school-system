// @/pages/admin/Awards.tsx
//
// Admin: "Awards" tab of Results & SBA — /dashboard/admin/awards
//
// Shows the overall top three learners of a term in every class and every
// grade level, and prints their certificates (gold 1st, silver 2nd, bronze
// 3rd). The admin can untick anyone before printing.
//
//   data     → services/awardsLoader.ts  (same numbers as Report Cards)
//   ranking  → services/awardsService.ts (top three, ties, pass rule)
//   PDF      → services/pdf/certificatePDF.ts

import { useMemo, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Award, Download, RefreshCw } from 'lucide-react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Btn, Card, Empty, Page, PageHead, PageSkeleton, PickList, plural } from '@/components/admin/kit';
import { useSchoolClasses } from '@/hooks/useSchoolClasses';
import { getCurrentAcademicTerm, type TermName } from '@/utils/academicTerm';
import { loadAwardStandings } from '@/services/awardsLoader';
import {
  computeAwards,
  levelKeyOf,
  levelLabelOf,
  testsLabel,
  toCertificates,
  winnerKey,
  type AwardGroup,
  type AwardWinner,
} from '@/services/awardsService';
import type { AwardScope, CertificateAward } from '@/services/pdf/certificatePDF';

const TERMS: TermName[] = ['Term 1', 'Term 2', 'Term 3'];

const MEDAL: Record<number, { label: string; className: string }> = {
  1: { label: '1st', className: 'bg-amber-100 text-amber-800 border-amber-300' },
  2: { label: '2nd', className: 'bg-slate-100 text-slate-700 border-slate-300' },
  3: { label: '3rd', className: 'bg-orange-100 text-orange-800 border-orange-300' },
};

type ScopeChoice = 'both' | AwardScope;

/** Saves PDF bytes as a file in the browser. */
function savePdf(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes.slice().buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function Awards() {
  const current = getCurrentAcademicTerm();
  const years = [current.year - 1, current.year, current.year + 1];
  const [term, setTerm] = useState<TermName>(current.term);
  const [year, setYear] = useState<number>(current.year);
  const [scope, setScope] = useState<ScopeChoice>('both');
  const [level, setLevel] = useState<string>('all');
  const [showScore, setShowScore] = useState(true);
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  /** Winners the admin unticked (by winnerKey). */
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { classes, isLoading: classesLoading } = useSchoolClasses({ isActive: true });
  const classList = useMemo(
    () => (classes ?? []).map(c => ({ id: c.id, name: c.name, type: c.type, level: c.level })),
    [classes],
  );

  const standings = useQuery({
    queryKey: ['awards', term, year, classList.map(c => c.id).join(',')],
    queryFn: () => loadAwardStandings(classList, term, year),
    enabled: classList.length > 0,
    staleTime: 60_000,
  });

  const levels = useMemo(() => {
    const seen = new Map<string, string>();
    for (const c of classList) seen.set(levelKeyOf(c), levelLabelOf(c));
    return [...seen.entries()].sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }));
  }, [classList]);

  const groups: AwardGroup[] = useMemo(() => {
    if (!standings.data) return [];
    const scopes: AwardScope[] = scope === 'both' ? ['class', 'level'] : [scope];
    return computeAwards(standings.data.classes, { scopes }).filter(g => level === 'all' || g.levelKey === level);
  }, [standings.data, scope, level]);

  const isIncluded = (g: AwardGroup, w: AwardWinner) => !excluded.has(winnerKey(g, w));
  const selectedCount = groups.reduce((n, g) => n + g.winners.filter(w => isIncluded(g, w)).length, 0);
  const pendingTotal = groups.filter(g => g.scope === 'class').reduce((n, g) => n + g.pendingCount, 0);

  const toggle = (g: AwardGroup, w: AwardWinner) =>
    setExcluded(prev => {
      const next = new Set(prev);
      const k = winnerKey(g, w);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  async function print(certs: CertificateAward[], filename: string, busyKey: string) {
    if (certs.length === 0 || !standings.data) return;
    setBusy(busyKey);
    setError(null);
    try {
      const { generateCertificatesPDF } = await import('@/services/pdf/certificatePDF');
      const bytes = await generateCertificatesPDF(certs, {
        term,
        year,
        testsLabel: testsLabel(standings.data.testLabels),
        showScore,
        issueDate: new Date(`${issueDate}T12:00:00`),
      });
      savePdf(bytes, filename);
    } catch (e) {
      console.error('Certificate PDF failed:', e);
      setError(e instanceof Error ? e.message : 'The certificates could not be made.');
    } finally {
      setBusy(null);
    }
  }

  const fileBase = `award-certificates-${term.replace(/\s+/g, '-')}-${year}`;
  const loading = classesLoading || standings.isLoading;

  return (
    <DashboardLayout activeTab="results-sba">
      <Page>
        <PageHead title="Awards" about="The top three in each class and each grade level, over all subjects and all of the term's tests. Same percentages as the report cards.">
          <PickList label="Term" className="w-28" value={term} onChange={e => setTerm(e.target.value as TermName)}>{TERMS.map(t => <option key={t}>{t}</option>)}</PickList>
          <PickList label="Year" className="w-24" value={year} onChange={e => setYear(Number(e.target.value))}>{years.map(y => <option key={y}>{y}</option>)}</PickList>
          <Btn className="h-11 w-11 px-0" title="Reload results" aria-label="Reload results" onClick={() => standings.refetch()} disabled={standings.isFetching}><RefreshCw size={16} className={standings.isFetching ? 'animate-spin' : ''} /></Btn>
        </PageHead>

        {/* What to print */}
        <Card className="flex flex-col gap-4 p-4 sm:px-6 sm:py-5 lg:flex-row lg:items-end">
          <PickList showLabel label="Awards" className="lg:w-52" value={scope} onChange={e => setScope(e.target.value as ScopeChoice)}>
            <option value="both">Class and grade level</option>
            <option value="class">Class only</option>
            <option value="level">Grade level only</option>
          </PickList>
          <PickList showLabel label="Level" className="lg:w-36" value={level} onChange={e => setLevel(e.target.value)}>
            <option value="all">All levels</option>
            {levels.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </PickList>
          <label className="block"><span className="mb-1.5 block text-[13px] font-medium text-slate-700">Date on certificates</span>
            <input type="date" value={issueDate} onChange={e => setIssueDate(e.target.value)} className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-base font-medium text-slate-800 sm:text-sm" />
          </label>
          <label className="flex h-11 cursor-pointer items-center gap-2.5 text-sm text-slate-700"><input type="checkbox" checked={showScore} onChange={e => setShowScore(e.target.checked)} className="h-4 w-4 rounded accent-blue-600" /> Print the % and grade</label>
          <Btn tone="primary" className="h-11 lg:ml-auto" busy={busy === 'all'} disabled={selectedCount === 0 || busy !== null} onClick={() => print(toCertificates(groups, term, year, isIncluded), `${fileBase}.pdf`, 'all')}>{busy !== 'all' && <Download size={16} />} Download {plural(selectedCount, 'certificate')}</Btn>
        </Card>

        {error && <Notice tone="error">{error}</Notice>}
        {standings.isError && (
          <Notice tone="error">Results could not be loaded: {(standings.error as Error)?.message ?? 'please try again.'}</Notice>
        )}
        {pendingTotal > 0 && !loading && (
          <Notice tone="warn">
            {pendingTotal} learner{pendingTotal === 1 ? ' has' : 's have'} tests still pending and {pendingTotal === 1 ? 'is' : 'are'} not ranked.
            Their averages could still change — print once all marks are in (see Results Monitor).
          </Notice>
        )}

        {loading && <PageSkeleton />}
        {!loading && standings.data && groups.length === 0 && <Card><Empty icon={<Award size={22} />} title={`No results for ${term} ${year} yet`} /></Card>}

        {/* Grade levels first, then classes */}
        {!loading && ([['Grade level awards', 'level'], ['Class awards', 'class']] as const).map(([heading, kind]) => {
          const list = groups.filter(g => g.scope === kind);
          if (!list.length) return null;
          return (
            <section key={kind}>
              <h2 className="mb-3 text-lg font-bold tracking-tight text-gray-900">{heading}</h2>
              <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                {list.map(g => (
                  <Card key={g.id} className="overflow-hidden">
                    <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
                      <div className="min-w-0"><h3 className="truncate text-[15px] font-semibold text-slate-900">{g.groupLabel}</h3>{g.pendingCount > 0 && <p className="mt-0.5 text-[13px] text-amber-700">{g.pendingCount} not ranked, tests pending</p>}</div>
                      <Btn size="sm" busy={busy === g.id} disabled={busy !== null || g.winners.every(w => !isIncluded(g, w))} title={`Download ${g.groupLabel} certificates`}
                        onClick={() => print(toCertificates([g], term, year, isIncluded), `${fileBase}-${g.groupLabel.replace(/\s+/g, '-')}${g.scope === 'level' ? '-level' : ''}.pdf`, g.id)}>{busy !== g.id && <Download size={14} />} PDF</Btn>
                    </div>
                    {g.winners.length === 0 ? (
                      <p className="border-t border-slate-100 px-4 py-4 text-sm text-slate-500 sm:px-5">No learner qualifies yet.</p>
                    ) : (
                      <ul className="divide-y divide-slate-100 border-t border-slate-100">
                        {g.winners.map(w => (
                          <li key={w.learnerId}>
                            <label className="flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-slate-50 sm:px-5">
                              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${MEDAL[w.position].className}`}>{w.tied ? '=' : ''}{MEDAL[w.position].label}</span>
                              <span className="min-w-0 flex-1"><span className={`block truncate text-sm font-semibold ${isIncluded(g, w) ? 'text-slate-900' : 'text-slate-400 line-through'}`}>{w.learnerName}</span>{g.scope === 'level' && <span className="block text-[13px] text-slate-500">{w.className}</span>}</span>
                              <span className="text-sm font-semibold tabular-nums text-slate-900">{w.percentage}%</span>
                              <input type="checkbox" checked={isIncluded(g, w)} onChange={() => toggle(g, w)} className="h-4 w-4 rounded accent-blue-600" aria-label={`Print certificate for ${w.learnerName}`} />
                            </label>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                ))}
              </div>
            </section>
          );
        })}
      </Page>
    </DashboardLayout>
  );
}

function Notice({ tone, children }: { tone: 'warn' | 'error'; children: ReactNode }) {
  const cls = tone === 'error' ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-900';
  return (
    <div className={`flex items-start gap-2.5 rounded-2xl px-5 py-4 text-sm ${cls}`}>
      <AlertCircle size={18} className="shrink-0 mt-0.5" />
      <div>{children}</div>
    </div>
  );
}
