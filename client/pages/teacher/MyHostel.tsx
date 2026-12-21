// @/pages/teacher/MyHostel.tsx — /dashboard/teacher/hostel
//
//   Hostel tutor                 "My Hostel": their hostel(s) (HostelCare).
//   Boarding Master / Assistant  "Boarding": the overview of every hostel
//                                (BoardingOverview), any hostel (HostelCare),
//                                and the hostels, boarders and day scholars
//                                (BoardingWorkspace; only the Boarding Master
//                                may add or edit hostels and their tutors).
// Who has which duty: hooks/useBoardingAccess.ts.
import { useEffect, useState } from 'react';
import { BedDouble, Loader2 } from 'lucide-react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useAuth } from '@/hooks/useAuth';
import { useBoardingAccess } from '@/hooks/useBoardingAccess';
import { coversAllHostels, mayManageHostels, roleTitle } from '@/services/boardingCare';
import { HostelCare } from '@/components/boarding/HostelCare';
import { BoardingOverview } from '@/components/boarding/BoardingOverview';
import { BoardingWorkspace } from '@/components/boarding/BoardingWorkspace';
import { useBoardingData } from '@/components/boarding/ClassBoardingList';

type View = 'overview' | 'hostel' | 'manage';

export default function MyHostel() {
  const { user } = useAuth();
  const { access, hasDuty, isLoading } = useBoardingAccess();
  const { hostels: hq } = useBoardingData();
  const all = coversAllHostels(access);
  const hostels = (hq.data ?? []).filter(h => all || access.tutorOf.includes(h.id));
  const [view, setView] = useState<View>('hostel');
  const [hostelId, setHostelId] = useState('');
  const actor = { uid: user?.uid ?? '', name: user?.fullName || 'Staff', role: roleTitle(access) };

  useEffect(() => { if (all) setView('overview'); }, [all]);
  useEffect(() => { if (!hostelId && hostels.length) setHostelId(hostels[0].id); }, [hostels, hostelId]);
  const hostel = hostels.find(h => h.id === hostelId);

  return (
    <DashboardLayout activeTab="my-hostel">
      <div className="p-3 sm:p-6 lg:p-8 max-w-6xl space-y-5">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900"><BedDouble className="text-sky-600" /> {all ? 'Boarding' : 'My Hostel'}</h1>
          <p className="text-sm text-gray-600">{roleTitle(access) || 'Boarding'} · boarders' wellbeing, bed checks, sick bay and exeats.</p>
        </div>

        {isLoading || hq.isLoading ? (
          <p className="flex items-center gap-2 text-sm text-gray-600"><Loader2 size={16} className="animate-spin" /> Loading…</p>
        ) : !hasDuty ? (
          <p className="text-sm text-gray-700">You are not a hostel tutor or boarding master. The admin gives these duties (hostel tutor: Admissions &amp; Classes → Boarding; Boarding Master: Teacher Management).</p>
        ) : (
          <>
            {all && (
              <div role="tablist" aria-label="Boarding views" className="inline-flex gap-1 rounded-xl bg-gray-100 p-1">
                {([['overview', 'All hostels'], ['hostel', 'One hostel'], ['manage', mayManageHostels(access) ? 'Hostels & boarders' : 'Boarders & day scholars']] as const).map(([v, label]) => (
                  <button key={v} role="tab" type="button" aria-selected={view === v} onClick={() => setView(v)}
                    className={`min-h-[40px] rounded-lg px-3 text-sm font-medium ${view === v ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}>{label}</button>
                ))}
              </div>
            )}

            {all && view === 'overview' && <BoardingOverview hostels={hq.data ?? []} onOpenHostel={id => { setHostelId(id); setView('hostel'); }} />}

            {(!all || view === 'hostel') && (
              hostels.length === 0 ? <p className="text-sm text-gray-700">No hostels yet.</p> : (
                <div className="space-y-4">
                  {hostels.length > 1 && (
                    <label className="block text-sm"><span className="text-gray-700">Hostel</span>
                      <select value={hostelId} onChange={e => setHostelId(e.target.value)} className="mt-1 block w-full max-w-xs rounded-lg border border-gray-300 px-3 py-2 text-sm">
                        {hostels.map(h => <option key={h.id} value={h.id}>{h.name}{h.isActive ? '' : ' (closed)'}</option>)}
                      </select>
                    </label>
                  )}
                  {hostel && <HostelCare key={hostel.id} hostel={hostel} actor={actor} />}
                </div>
              )
            )}

            {all && view === 'manage' && <BoardingWorkspace user={actor} canManageHostels={mayManageHostels(access)} />}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
