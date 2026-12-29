// @/components/admissions/TeacherRolesSection.tsx
//
// School-wide roles on the teacher's page in Teacher Management (beside
// their class assignments): Admissions officer, Guidance & counselling officer, Stores officer, Transport officer.

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { assignAdmissionsOfficer, endAdmissionsOfficer, listAdmissionsOfficers } from '@/services/admissionsService';
import { assignStoresOfficer, endStoresOfficer, listStoresOfficers } from '@/services/storesService';
import { assignTransportOfficer, endTransportOfficer, listTransportOfficers } from '@/services/fleetService';
import { assignGuidanceOfficer, endGuidanceOfficer, listGuidanceOfficers } from '@/services/guidanceService';
import { assignBoardingAssistant, assignBoardingMaster, endBoardingAssistant, endBoardingMaster, listBoardingAssistants, listBoardingMasters } from '@/services/boardingCareService';

type Teacher = { id: string; name: string; email?: string };
type Actor = { uid: string; name: string };
type RoleLite = { teacherId: string; status: 'active' | 'ended'; startDate?: Date };

function RoleRow(props: {
  title: string;
  activeText: string;
  assignLabel: string;
  queryKey: string[];
  list: () => Promise<RoleLite[]>;
  assign: (t: Teacher, by: Actor) => Promise<void>;
  end: (teacherId: string, by: Actor) => Promise<void>;
  teacher: Teacher;
  isAdmin: boolean;
  actor: Actor;
}) {
  const { teacher, isAdmin, actor } = props;
  const queryClient = useQueryClient();
  const q = useQuery({ queryKey: props.queryKey, queryFn: props.list });
  const role = (q.data ?? []).find(r => r.teacherId === teacher.id && r.status === 'active');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const toggle = async () => {
    setBusy(true);
    setError('');
    try {
      if (role) await props.end(teacher.id, actor);
      else await props.assign(teacher, actor);
      await queryClient.invalidateQueries({ queryKey: props.queryKey });
      await queryClient.invalidateQueries({ queryKey: ['staffRoles'] });
    } catch (e: any) {
      setError(e?.message || 'Could not update the role.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div>
        <p className="font-semibold text-gray-900 text-sm">{props.title}</p>
        <p className="mt-0.5 text-[13px] leading-snug text-slate-500">
          {q.isLoading ? 'Checking…' : role
            ? `${props.activeText}${role.startDate ? ` · since ${role.startDate.toLocaleDateString('en-GB')}` : ''}`
            : 'Not assigned'}
        </p>
        {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
      </div>
      {isAdmin && (
        <button
          onClick={toggle}
          disabled={busy || q.isLoading}
          aria-label={role ? `Remove role: ${props.title}` : props.assignLabel}
          className={`flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-[13px] font-semibold transition disabled:opacity-50 ${
            role ? 'border-transparent bg-red-50 text-red-700 hover:bg-red-100' : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
          }`}
        >
          {busy && <Loader2 size={12} className="animate-spin" />}
          {role ? 'Remove' : 'Assign'}
        </button>
      )}
    </div>
  );
}

export function TeacherRolesSection(props: { teacher: Teacher; isAdmin: boolean; actor: Actor }) {
  return (
    <div>
      <h3 className="mb-3 text-[15px] font-semibold text-slate-900">School roles</h3>
      <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
        <RoleRow
          {...props}
          title="Admissions officer"
          activeText="Enrols new learners"
          assignLabel="Make admissions officer"
          queryKey={['admissions', 'officers']}
          list={listAdmissionsOfficers}
          assign={assignAdmissionsOfficer}
          end={endAdmissionsOfficer}
        />
        <RoleRow
          {...props}
          title="Guidance & counselling officer"
          activeText="Sponsored learners' results and sponsor codes"
          assignLabel="Make guidance officer"
          queryKey={['guidance', 'officers']}
          list={listGuidanceOfficers}
          assign={assignGuidanceOfficer}
          end={endGuidanceOfficer}
        />
        <RoleRow
          {...props}
          title="Boarding Master"
          activeText="In charge of all hostels: bed checks, boarders' welfare, hostels and tutors"
          assignLabel="Make Boarding Master"
          queryKey={['boarding', 'masters']}
          list={listBoardingMasters}
          assign={assignBoardingMaster}
          end={endBoardingMaster}
        />
        <RoleRow
          {...props}
          title="Assistant Boarding Master"
          activeText="Stands in for the Boarding Master in all hostels (cannot add or edit hostels)"
          assignLabel="Make Assistant Boarding Master"
          queryKey={['boarding', 'assistants']}
          list={listBoardingAssistants}
          assign={assignBoardingAssistant}
          end={endBoardingAssistant}
        />
        <RoleRow
          {...props}
          title="Stores officer"
          activeText="Keeps the school stores: receives goods and issues approved requests"
          assignLabel="Make stores officer"
          queryKey={['stores', 'officers']}
          list={listStoresOfficers}
          assign={assignStoresOfficer}
          end={endStoresOfficer}
        />
        <RoleRow
          {...props}
          title="Transport officer"
          activeText="Fills the vehicle and genset log books: journeys, fuel coupons, service"
          assignLabel="Make transport officer"
          queryKey={['transport', 'officers']}
          list={listTransportOfficers}
          assign={assignTransportOfficer}
          end={endTransportOfficer}
        />
      </div>
    </div>
  );
}
