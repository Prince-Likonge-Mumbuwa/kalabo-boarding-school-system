// @/components/boarding/BoardingWorkspace.tsx — Boarding: how many learners
// board, the hostels and their beds, and a class-by-class list to mark
// boarders and day scholars.
//
//   Admin                Admissions & Classes → Boarding (/dashboard/admin/boarding):
//                        everything, including creating and editing hostels.
//   Admissions officer   Admissions → Boarding: counts, hostels (read only),
//                        marking any class.
//   Boarding Master      My Hostel → "Hostels & boarders" (hostel editing; the
//                        Assistant sees it without hostel editing).
// The admin's tab also shows the all-hostels overview and the care of any
// hostel (bed checks, sick bay, exeats, notes) — showCare.
// Form teachers mark their own class from My Class (ClassBoardingList).
import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BedDouble, Home, Loader2, Pencil, Plus, Trash2, X } from '@/components/icons';
import { teacherService } from '@/services/schoolService';
import { deleteHostel, saveHostel, setHostelActive, type Actor } from '@/services/hostelService';
import { GENDER_LABEL, boardingSummary, checkHostel, hostelOccupancy, type Hostel, type HostelGender } from '@/services/boardingPlan';
import { BOARDING_KEY, ClassBoardingList, useBoardingData } from './ClassBoardingList';
import { BoardingOverview } from './BoardingOverview';
import { HostelCare } from './HostelCare';

export function BoardingWorkspace({ user, canManageHostels, showCare = false }: { user: Actor; canManageHostels: boolean; showCare?: boolean }) {
  const { hostels: hq, learners: lq } = useBoardingData();
  const hostels = hq.data ?? [];
  const learners = lq.data ?? [];
  const use = useMemo(() => hostelOccupancy(hostels, learners), [hostels, learners]);
  const summary = useMemo(() => boardingSummary(learners), [learners]);
  const [editing, setEditing] = useState<Hostel | 'new' | null>(null);
  const [classId, setClassId] = useState('');
  const [careId, setCareId] = useState('');

  const classes = useMemo(() => {
    const m = new Map<string, { id: string; name: string; sort: string; notSet: number }>();
    for (const l of learners) {
      if (!l.classId) continue;
      const c = m.get(l.classId) ?? { id: l.classId, name: l.className || l.classId, sort: `${l.classType === 'grade' ? 'b' : 'a'}${String(l.classLevel ?? 99).padStart(2, '0')}${l.className}`, notSet: 0 };
      if (!l.boarding) c.notSet++;
      m.set(l.classId, c);
    }
    return [...m.values()].sort((a, b) => a.sort.localeCompare(b.sort));
  }, [learners]);

  if (hq.isLoading || lq.isLoading) return <p className="flex items-center gap-2 text-sm text-slate-600"><Loader2 size={16} className="animate-spin" /> Loading boarding…</p>;
  if (hq.error || lq.error) return <p className="text-sm text-red-700">{((hq.error || lq.error) as Error).message}</p>;

  const beds = hostels.filter(h => h.isActive).reduce((n, h) => n + h.beds, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Tile label="Boarders" value={summary.boarders} sub={`${summary.boys} boys · ${summary.girls} girls`} />
        <Tile label="Day scholars" value={summary.day} />
        <Tile label="Not set yet" value={summary.notSet} sub={summary.notSet ? 'mark them below' : 'all marked'} warn={summary.notSet > 0} />
        <Tile label="Beds" value={beds} sub={`${Math.max(0, beds - summary.boarders + summary.noHostel)} free`} />
      </div>
      {summary.noHostel > 0 && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {summary.noHostel} boarder{summary.noHostel === 1 ? ' has' : 's have'} no hostel yet. Give them one in the class lists below{canManageHostels ? ', or add beds or a hostel' : ''}.
        </p>
      )}

      {showCare && hostels.length > 0 && (
        <Section title="Bed checks and welfare" icon={<BedDouble size={16} className="text-blue-600" />}>
          <BoardingOverview hostels={hostels} onOpenHostel={setCareId} />
          <label className="mt-4 block text-sm">
            <span className="text-slate-700">Look after a hostel</span>
            <select value={careId} onChange={e => setCareId(e.target.value)} className="mt-1 block w-full max-w-xs rounded-xl border border-slate-200 px-3 py-2 text-sm">
              <option value="">Choose a hostel…</option>
              {hostels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </label>
          {careId && hostels.find(h => h.id === careId) && (
            <div className="mt-3"><HostelCare key={careId} hostel={hostels.find(h => h.id === careId)!} actor={{ ...user, role: 'Admin' }} /></div>
          )}
        </Section>
      )}

      <Section title="Hostels" icon={<Home size={16} className="text-blue-600" />}
        action={canManageHostels && <button type="button" onClick={() => setEditing('new')} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"><Plus size={14} /> Add hostel</button>}>
        {hostels.length === 0 ? (
          <p className="text-sm text-slate-600">{canManageHostels ? 'No hostels yet. Add the school\'s hostels (name, boys or girls, number of beds).' : 'The admin has not added any hostels yet.'}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-slate-500"><tr><th className="py-1.5 pr-3">Hostel</th><th className="py-1.5 pr-3">For</th><th className="py-1.5 pr-3">Beds used</th><th className="py-1.5 pr-3">Tutor</th>{canManageHostels && <th />}</tr></thead>
              <tbody>
                {hostels.map(h => {
                  const u = use.get(h.id)!;
                  const pct = h.beds ? Math.min(100, Math.round((u.used / h.beds) * 100)) : 0;
                  return (
                    <tr key={h.id} className={`border-t border-slate-100 ${h.isActive ? '' : 'text-slate-400'}`}>
                      <td className="py-2 pr-3 font-medium">{h.name}{!h.isActive && <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs">closed</span>}</td>
                      <td className="py-2 pr-3">{GENDER_LABEL[h.gender]}</td>
                      <td className="py-2 pr-3 min-w-[180px]">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 rounded bg-slate-100"><div className={`h-2 rounded ${pct >= 100 ? 'bg-rose-500' : pct >= 85 ? 'bg-amber-500' : 'bg-blue-500'}`} style={{ width: `${pct}%` }} /></div>
                          <span className="tabular-nums text-xs">{u.used}/{h.beds}</span>
                        </div>
                        {u.mismatched > 0 && <span className="text-xs text-rose-600">{u.mismatched} learner(s) of the other sex</span>}
                      </td>
                      <td className="py-2 pr-3 text-slate-600">
                        {canManageHostels ? (
                          <button type="button" onClick={() => setEditing(h)} className={h.tutorName ? 'hover:underline' : 'rounded border border-dashed border-blue-400 px-2 py-0.5 text-xs text-blue-700 hover:bg-blue-50'}
                            aria-label={h.tutorName ? `Change tutor of ${h.name}` : `Choose tutor for ${h.name}`}>
                            {h.tutorName || '+ Choose tutor'}
                          </button>
                        ) : (h.tutorName || '—')}
                      </td>
                      {canManageHostels && (
                        <td className="py-2 text-right whitespace-nowrap">
                          <button type="button" onClick={() => setEditing(h)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" aria-label={`Edit ${h.name}`}><Pencil size={14} /></button>
                          <HostelActions hostel={h} used={u.used} user={user} />
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {summary.byLevel.length > 0 && (
        <Section title="By form and grade" icon={<BedDouble size={16} className="text-blue-600" />}>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500"><tr><th className="py-1.5">Level</th><th className="py-1.5 text-right">Boarders</th><th className="py-1.5 text-right">Day</th><th className="py-1.5 text-right">Not set</th><th className="py-1.5 text-right">Total</th></tr></thead>
            <tbody>
              {summary.byLevel.map(r => (
                <tr key={r.label} className="border-t border-slate-100 tabular-nums">
                  <td className="py-1.5">{r.label}</td><td className="py-1.5 text-right">{r.boarders}</td><td className="py-1.5 text-right">{r.day}</td>
                  <td className={`py-1.5 text-right ${r.notSet ? 'text-amber-700' : ''}`}>{r.notSet}</td><td className="py-1.5 text-right">{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}

      <Section title="Mark boarders and day scholars" icon={<BedDouble size={16} className="text-blue-600" />}>
        <label className="block text-sm">
          <span className="text-slate-700">Class</span>
          <select value={classId} onChange={e => setClassId(e.target.value)} className="mt-1 block w-full max-w-xs rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="">Choose a class…</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}{c.notSet ? ` (${c.notSet} not set)` : ''}</option>)}
          </select>
        </label>
        {classId && <div className="mt-3"><ClassBoardingList classId={classId} /></div>}
      </Section>

      {editing && <HostelDialog hostel={editing === 'new' ? null : editing} others={hostels} used={editing === 'new' ? 0 : use.get(editing.id)?.used ?? 0} user={user} onClose={() => setEditing(null)} />}
    </div>
  );
}

function Tile({ label, value, sub, warn }: { label: string; value: number; sub?: string; warn?: boolean }) {
  return (
    <div className={`rounded-xl border bg-white p-3 ${warn ? 'border-amber-200' : 'border-slate-200'}`}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-2xl font-bold tabular-nums text-gray-900">{value}</p>
      {sub && <p className={`text-xs ${warn ? 'text-amber-700' : 'text-slate-500'}`}>{sub}</p>}
    </div>
  );
}

function Section({ title, icon, action, children }: { title: string; icon: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold text-gray-900">{icon}{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

function HostelActions({ hostel, used, user }: { hostel: Hostel; used: number; user: Actor }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true);
    try { await fn(); await qc.invalidateQueries({ queryKey: BOARDING_KEY }); toast.success(ok); }
    catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  if (busy) return <Loader2 size={14} className="inline animate-spin text-slate-400" />;
  return (
    <>
      <button type="button" onClick={() => run(() => setHostelActive(hostel.id, !hostel.isActive, user), hostel.isActive ? `${hostel.name} closed to new boarders.` : `${hostel.name} open again.`)}
        className="rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-100">{hostel.isActive ? 'Close' : 'Open'}</button>
      {used === 0 && (
        <button type="button" aria-label={`Delete ${hostel.name}`} onClick={() => { if (window.confirm(`Delete ${hostel.name}? It has no boarders.`)) void run(() => deleteHostel(hostel.id), `${hostel.name} deleted.`); }}
          className="rounded p-1.5 text-slate-500 hover:bg-slate-100"><Trash2 size={14} /></button>
      )}
    </>
  );
}

function HostelDialog({ hostel, others, used, user, onClose }: { hostel: Hostel | null; others: Hostel[]; used: number; user: Actor; onClose: () => void }) {
  const qc = useQueryClient();
  const teachers = useQuery({ queryKey: ['teachers'], queryFn: teacherService.getTeachers, staleTime: 60_000 });
  const [name, setName] = useState(hostel?.name ?? '');
  const [gender, setGender] = useState<HostelGender | ''>(hostel?.gender ?? '');
  const [beds, setBeds] = useState(String(hostel?.beds ?? ''));
  const [tutorId, setTutorId] = useState(hostel?.tutorTeacherId ?? '');
  const [saving, setSaving] = useState(false);
  const problems = checkHostel({ name, gender: gender || undefined, beds: Number(beds) }, others.filter(h => h.id !== hostel?.id), used);
  const genderLocked = !!hostel && used > 0;

  const save = async () => {
    setSaving(true);
    try {
      const tutor = (teachers.data ?? []).find((t: any) => t.id === tutorId) as any;
      await saveHostel({ name, gender: gender as HostelGender, beds: Number(beds), tutorTeacherId: tutorId || null, tutorName: tutor?.name ?? tutor?.fullName ?? null }, user, hostel?.id);
      await qc.invalidateQueries({ queryKey: BOARDING_KEY });
      toast.success(hostel ? 'Hostel saved.' : 'Hostel added.');
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={hostel ? `Edit ${hostel.name}` : 'Add hostel'}>
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">{hostel ? `Edit ${hostel.name}` : 'Add hostel'}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
        </div>
        <div className="space-y-3">
          <label className="block text-sm"><span className="font-medium text-slate-700">Name</span>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Zambezi House" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <div className="text-sm" role="group" aria-labelledby="hostel-for-label">
            <span id="hostel-for-label" className="font-medium text-slate-700">For</span>
            <div className="mt-1 flex gap-2">
              {(['male', 'female'] as const).map(g => (
                <button key={g} type="button" disabled={genderLocked && g !== gender} onClick={() => setGender(g)}
                  className={`flex-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-40 ${gender === g ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white'}`}>
                  {GENDER_LABEL[g]}
                </button>
              ))}
            </div>
            {genderLocked && <span className="mt-1 block text-xs text-slate-500">{used} boarders are in this hostel, so it can't change between boys and girls.</span>}
          </div>
          <label className="block text-sm"><span className="font-medium text-slate-700">Number of beds</span>
            <input type="number" min={Math.max(1, used)} value={beds} onChange={e => setBeds(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <label className="block text-sm"><span className="font-medium text-slate-700">Hostel tutor (optional)</span>
            <select value={tutorId} onChange={e => setTutorId(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
              <option value="">None</option>
              {(teachers.data ?? []).map((t: any) => <option key={t.id} value={t.id}>{t.name ?? t.fullName}</option>)}
            </select>
          </label>
          {(name || beds || gender) && problems.length > 0 && <p className="text-sm text-red-700">{problems[0]}</p>}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">Cancel</button>
          <button type="button" onClick={save} disabled={saving || problems.length > 0} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50">
            {saving && <Loader2 size={14} className="animate-spin" />} {hostel ? 'Save' : 'Add hostel'}
          </button>
        </div>
      </div>
    </div>
  );
}
