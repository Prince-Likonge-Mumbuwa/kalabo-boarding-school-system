// @/components/boarding/ClassBoardingList.tsx — one class's learners: mark
// each as Boarder or Day scholar, and give boarders a hostel. Saves the
// changes together (services/hostelService.ts saveBoardingChanges, which
// checks beds again so a full hostel can't be overfilled).
//
// Used by: the admin's Boarding tab, admissions officers (Admissions →
// Boarding) and form teachers (My Class), for their own class.
import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BedDouble, Loader2, Save } from '@/components/icons';
import { listHostels, loadBoardingLearners, saveBoardingChanges, type BoardingChange } from '@/services/hostelService';
import { chooseHostel, hostelOccupancy, type Boarding, type BoardingLearner, type Hostel, type HostelUse } from '@/services/boardingPlan';

export const BOARDING_KEY = ['boarding'] as const;

export function useBoardingData() {
  const hostels = useQuery({ queryKey: [...BOARDING_KEY, 'hostels'], queryFn: listHostels, staleTime: 60_000 });
  const learners = useQuery({ queryKey: [...BOARDING_KEY, 'learners'], queryFn: loadBoardingLearners, staleTime: 60_000 });
  return { hostels, learners };
}

type Draft = Record<string, { boarding: Boarding | null; hostelId: string | null }>;

/** Beds used once the unsaved changes are counted in. */
function useWithDraft(hostels: Hostel[], learners: BoardingLearner[], draft: Draft): Map<string, HostelUse> {
  return useMemo(() => {
    const merged = learners.map(l => (draft[l.id] ? { ...l, ...draft[l.id] } : l));
    return hostelOccupancy(hostels, merged);
  }, [hostels, learners, draft]);
}

export function ClassBoardingList({ classId }: { classId: string }) {
  const qc = useQueryClient();
  const { hostels: hq, learners: lq } = useBoardingData();
  const [draft, setDraft] = useState<Draft>({});
  const [saving, setSaving] = useState(false);
  const hostels = hq.data ?? [];
  const all = lq.data ?? [];
  const use = useWithDraft(hostels, all, draft);
  const rows = useMemo(() => all.filter(l => l.classId === classId).sort((a, b) => a.fullName.localeCompare(b.fullName)), [all, classId]);

  if (hq.isLoading || lq.isLoading) return <p className="flex items-center gap-2 text-sm text-slate-600"><Loader2 size={14} className="animate-spin" /> Loading learners…</p>;
  if (hq.error || lq.error) return <p className="text-sm text-red-700">{((hq.error || lq.error) as Error).message}</p>;
  if (!rows.length) return <p className="text-sm text-slate-600">No active learners in this class.</p>;

  const current = (l: BoardingLearner) => draft[l.id] ?? { boarding: l.boarding ?? null, hostelId: l.hostelId ?? null };
  const changed = Object.keys(draft).filter(id => {
    const l = all.find(x => x.id === id)!;
    const d = draft[id];
    return d.boarding !== (l.boarding ?? null) || d.hostelId !== (l.hostelId ?? null);
  });

  const setBoarding = (l: BoardingLearner, boarding: Boarding) =>
    setDraft(prev => {
      if (boarding === 'day') return { ...prev, [l.id]: { boarding, hostelId: null } };
      const cur = prev[l.id] ?? { boarding: l.boarding ?? null, hostelId: l.hostelId ?? null };
      if (cur.boarding === 'boarder' && cur.hostelId) return { ...prev, [l.id]: { ...cur, boarding } };
      // New boarder: the hostel of their sex with the most free beds (counting unsaved changes).
      const merged = all.map(x => (prev[x.id] ? { ...x, ...prev[x.id] } : x));
      const pick = chooseHostel(hostels, hostelOccupancy(hostels, merged), l.gender);
      return { ...prev, [l.id]: { boarding, hostelId: pick?.hostel.id ?? null } };
    });

  const setAll = (boarding: Boarding) => {
    for (const l of rows) if (!current(l).boarding) setBoarding(l, boarding);
  };

  const save = async () => {
    setSaving(true);
    try {
      const changes: BoardingChange[] = changed.map(id => ({ learnerId: id, boarding: draft[id].boarding, hostelId: draft[id].hostelId }));
      const n = await saveBoardingChanges(changes);
      setDraft({});
      await qc.invalidateQueries({ queryKey: BOARDING_KEY });
      toast.success(`Saved ${n} learner${n === 1 ? '' : 's'}.`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const notSet = rows.filter(l => !current(l).boarding).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
        <span>
          {rows.filter(l => current(l).boarding === 'boarder').length} boarders · {rows.filter(l => current(l).boarding === 'day').length} day scholars
          {notSet ? ` · ${notSet} not set` : ''}
        </span>
        {notSet > 0 && (
          <>
            <span className="text-slate-400">|</span>
            <span>Set the {notSet} not set as:</span>
            <button type="button" onClick={() => setAll('day')} className="rounded border border-slate-200 px-2 py-0.5 hover:bg-slate-50">Day scholars</button>
            <button type="button" onClick={() => setAll('boarder')} className="rounded border border-slate-200 px-2 py-0.5 hover:bg-slate-50">Boarders</button>
          </>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-600">
            <tr><th className="px-3 py-2">Learner</th><th className="px-3 py-2">Boarding</th><th className="px-3 py-2">Hostel</th></tr>
          </thead>
          <tbody>
            {rows.map(l => {
              const c = current(l);
              const isChanged = changed.includes(l.id);
              const options = hostels.filter(h => (!l.gender || h.gender === l.gender) && (h.isActive || h.id === c.hostelId));
              return (
                <tr key={l.id} className={`border-t border-slate-100 ${isChanged ? 'bg-amber-50/50' : ''}`}>
                  <td className="px-3 py-1.5">
                    <div className="font-medium text-gray-900">{l.fullName}</div>
                    <div className="text-xs text-slate-500">{l.studentId || ''}{l.gender ? ` · ${l.gender === 'male' ? 'M' : 'F'}` : ''}</div>
                  </td>
                  <td className="px-3 py-1.5">
                    <div className="inline-flex rounded-xl border border-slate-200 p-0.5" role="group" aria-label={`Boarding for ${l.fullName}`}>
                      {(['boarder', 'day'] as const).map(b => (
                        <button
                          key={b}
                          type="button"
                          aria-pressed={c.boarding === b}
                          onClick={() => setBoarding(l, b)}
                          className={`rounded-md px-2.5 py-1 text-xs ${c.boarding === b ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
                        >
                          {b === 'boarder' ? 'Boarder' : 'Day'}
                        </button>
                      ))}
                    </div>
                    {!c.boarding && <span className="ml-2 text-xs text-amber-700">not set</span>}
                  </td>
                  <td className="px-3 py-1.5">
                    {c.boarding === 'boarder' ? (
                      <select
                        aria-label={`Hostel for ${l.fullName}`}
                        value={c.hostelId ?? ''}
                        onChange={e => setDraft(prev => ({ ...prev, [l.id]: { boarding: 'boarder', hostelId: e.target.value || null } }))}
                        className="rounded border border-slate-200 px-2 py-1 text-xs"
                      >
                        <option value="">No hostel yet</option>
                        {options.map(h => {
                          const u = use.get(h.id)!;
                          const full = u.free <= 0 && h.id !== c.hostelId;
                          return <option key={h.id} value={h.id} disabled={full}>{h.name} ({u.used}/{h.beds}){full ? ' full' : ''}</option>;
                        })}
                      </select>
                    ) : <span className="text-xs text-slate-400">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {hostels.length === 0 && (
        <p className="flex items-center gap-1.5 text-xs text-slate-600"><BedDouble size={14} /> No hostels yet: boarders can be marked now and given a hostel once the admin creates hostels.</p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={saving || changed.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save {changed.length || ''} change{changed.length === 1 ? '' : 's'}
        </button>
        {changed.length > 0 && <button type="button" onClick={() => setDraft({})} className="text-sm text-slate-600 underline">Undo changes</button>}
      </div>
    </div>
  );
}

/** The class list in a window (My Class). */
export function ClassBoardingDialog({ open, onClose, classId, className }: { open: boolean; onClose: () => void; classId: string; className: string }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={`Boarding for ${className}`}>
      <div className="my-8 w-full max-w-3xl rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Boarding · {className}</h3>
            <p className="text-sm text-slate-600">Mark each learner as a boarder or day scholar. Boarders are given the hostel with the most free beds; you can change it.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-slate-500 hover:bg-slate-100">✕</button>
        </div>
        <ClassBoardingList classId={classId} />
      </div>
    </div>
  );
}
