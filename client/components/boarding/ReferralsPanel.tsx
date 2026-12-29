// @/components/boarding/ReferralsPanel.tsx — learners a hostel tutor or the
// Boarding Master referred to guidance & counselling (welfare notes with
// category 'referral', services/boardingCareService.ts listReferrals).
// Shown in Guidance & Counselling → Hostel referrals.
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from '@/components/icons';
import { listReferrals } from '@/services/boardingCareService';

export function ReferralsPanel() {
  const q = useQuery({ queryKey: ['boarding', 'care', 'referrals'], queryFn: listReferrals, staleTime: 60_000 });
  if (q.isLoading) return <p className="flex items-center gap-2 p-4 text-sm text-slate-600"><Loader2 size={16} className="animate-spin" /> Loading referrals…</p>;
  if (q.error) return <p className="p-4 text-sm text-red-700">{(q.error as Error).message}</p>;
  const list = q.data ?? [];
  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-600">Boarders referred by their hostel tutor or the Boarding Master. Follow them up and talk to the tutor.</p>
      {list.length === 0 ? <p className="text-sm text-slate-600">No referrals.</p> : list.map(n => (
        <div key={n.id} className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="text-base font-semibold text-gray-900">{n.learnerName}</span>
            <span>{new Date(n.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · referred by {n.byName}</span>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-slate-800">{n.text}</p>
        </div>
      ))}
    </div>
  );
}
