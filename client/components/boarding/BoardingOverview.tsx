// @/components/boarding/BoardingOverview.tsx — all hostels at a glance, for
// the Boarding Master, the Assistant and the admin:
//   * boarders absent at a bed check and not found yet (most urgent),
//   * exeats not back on time,
//   * who is in the sick bay / on exeat,
//   * each hostel's last bed check (and hostels not checked for 3 days).
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Loader2 } from '@/components/icons';
import { isOverdue, stillMissing } from '@/services/boardingCare';
import { listBedChecks, listLeave } from '@/services/boardingCareService';
import type { Hostel } from '@/services/boardingPlan';
import { CARE_KEY } from './HostelCare';

const when = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

export function BoardingOverview({ hostels, onOpenHostel }: { hostels: Hostel[]; onOpenHostel?: (id: string) => void }) {
  const checksQ = useQuery({ queryKey: [...CARE_KEY, 'all', 'checks'], queryFn: () => listBedChecks({}), staleTime: 60_000 });
  const leaveQ = useQuery({ queryKey: [...CARE_KEY, 'all', 'leave'], queryFn: () => listLeave(), staleTime: 60_000 });
  const now = new Date();
  const missing = useMemo(() => stillMissing(checksQ.data ?? []), [checksQ.data]);
  const away = leaveQ.data ?? [];
  const overdue = away.filter(l => isOverdue(l, now));
  const lastCheck = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of checksQ.data ?? []) if (c.status === 'done' && !m.has(c.hostelId)) m.set(c.hostelId, c.startedAt);
    return m;
  }, [checksQ.data]);
  const hostelName = (id: string) => hostels.find(h => h.id === id)?.name ?? id;

  if (checksQ.isLoading || leaveQ.isLoading) return <p className="flex items-center gap-2 text-sm text-slate-600"><Loader2 size={14} className="animate-spin" /> Checking all hostels…</p>;
  if (checksQ.error || leaveQ.error) return <p className="text-sm text-red-700">{((checksQ.error || leaveQ.error) as Error).message}</p>;

  return (
    <div className="space-y-3">
      {missing.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm">
          <p className="flex items-center gap-2 font-semibold text-rose-900"><AlertTriangle size={16} /> Absent at a bed check and not found yet</p>
          <ul className="mt-1 space-y-0.5 text-rose-900">
            {missing.map(m => (
              <li key={`${m.check.id}-${m.learnerId}`}>
                <b>{m.name}</b> · {m.check.hostelName} · check of {when(m.check.startedAt)} by {m.check.byName}
                {onOpenHostel && <button type="button" onClick={() => onOpenHostel(m.check.hostelId)} className="ml-2 text-xs underline">open hostel</button>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {overdue.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">
          <p className="flex items-center gap-2 font-semibold text-amber-900"><AlertTriangle size={16} /> Exeats not back on time</p>
          <ul className="mt-1 text-amber-900">{overdue.map(l => <li key={l.id}><b>{l.learnerName}</b> · {hostelName(l.hostelId)} · due back {when(l.until)}</li>)}</ul>
        </div>
      )}
      {missing.length === 0 && overdue.length === 0 && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">All boarders accounted for at the last bed checks, and no overdue exeats.</p>
      )}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-600"><tr><th className="px-3 py-2">Hostel</th><th className="px-3 py-2">Tutor</th><th className="px-3 py-2">Last bed check</th><th className="px-3 py-2">Away now</th></tr></thead>
          <tbody>
            {hostels.filter(h => h.isActive).map(h => {
              const last = lastCheck.get(h.id);
              const stale = !last || now.getTime() - new Date(last).getTime() > 3 * 86_400_000;
              const awayHere = away.filter(l => l.hostelId === h.id);
              return (
                <tr key={h.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium">{onOpenHostel ? <button type="button" onClick={() => onOpenHostel(h.id)} className="text-blue-700 underline">{h.name}</button> : h.name}</td>
                  <td className="px-3 py-2 text-slate-600">{h.tutorName || <span className="text-amber-700">no tutor</span>}</td>
                  <td className={`px-3 py-2 ${stale ? 'text-amber-700' : 'text-slate-700'}`}>{last ? when(last) : 'none in 30 days'}{stale && last ? ' (over 3 days ago)' : ''}</td>
                  <td className="px-3 py-2 text-slate-700">{awayHere.length ? `${awayHere.filter(l => l.kind === 'sickbay').length} sick bay · ${awayHere.filter(l => l.kind === 'exeat').length} exeat` : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
