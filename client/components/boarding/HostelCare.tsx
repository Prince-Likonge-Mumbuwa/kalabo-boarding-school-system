// @/components/boarding/HostelCare.tsx — looking after ONE hostel:
//
//   Boarders           who is in the hostel, bed numbers, health notes,
//                      guardian phone; sick bay, exeat, note and SMS buttons
//   Bed checks         start a random bed check (or carry on an unfinished one),
//                      mark In bed / Absent / Excused, follow up the absent,
//                      history and boarders absent again and again
//   Sick bay & exeats  who is away now, overdue exeats, mark back
//   Welfare notes      private notes and referrals to guidance
//
// Used by the hostel tutor and the Boarding Master / Assistant (My Hostel,
// pages/teacher/MyHostel.tsx) and by the admin (Admissions & Classes → Boarding).
// Rules: services/boardingCare.ts · Firestore: services/boardingCareService.ts.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertTriangle, BedDouble, CheckCircle2, ClipboardList, HeartPulse, Loader2, MessageSquare, NotebookPen, Plane, Save, X } from '@/components/icons';
import {
  LEAVE_LABEL, WELFARE_LABEL, awayNow, bedOrder, countCheck, duplicateBeds, guardianTemplate, isOverdue, repeatAbsentees, SMS_MAX,
  type BedCheck, type BedEntry, type BedStatus, type BoardingLeave, type LeaveKind, type WelfareCategory,
} from '@/services/boardingCare';
import {
  addLeave, addWelfareNote, finishBedCheck, getBedCheck, listBedChecks, listLeave, listWelfareNotes, loadHostelBoarders,
  markReturned, recordFollowUp, saveBedCheckEntries, saveBedNumbers, sendGuardianSms, startBedCheck, type Actor, type Boarder,
} from '@/services/boardingCareService';
import type { Hostel } from '@/services/boardingPlan';

export const CARE_KEY = ['boarding', 'care'] as const;
type Tab = 'boarders' | 'check' | 'leave' | 'notes';

const when = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
const localNow = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

export function HostelCare({ hostel, actor }: { hostel: Hostel; actor: Actor }) {
  const [tab, setTab] = useState<Tab>('boarders');
  const boardersQ = useQuery({ queryKey: [...CARE_KEY, hostel.id, 'boarders'], queryFn: () => loadHostelBoarders(hostel.id) });
  const leaveQ = useQuery({ queryKey: [...CARE_KEY, hostel.id, 'leave'], queryFn: () => listLeave(hostel.id) });
  const checksQ = useQuery({ queryKey: [...CARE_KEY, hostel.id, 'checks'], queryFn: () => listBedChecks({ hostelId: hostel.id }) });
  const boarders = useMemo(() => bedOrder(boardersQ.data ?? []), [boardersQ.data]);
  const leave = leaveQ.data ?? [];
  const away = useMemo(() => awayNow(leave, new Date()), [leave]);
  const openCheck = (checksQ.data ?? []).find(c => c.status === 'open');
  const overdue = leave.filter(l => isOverdue(l, new Date())).length;

  const [dialog, setDialog] = useState<{ kind: 'leave' | 'note' | 'sms'; learner: Boarder; leaveKind?: LeaveKind; category?: WelfareCategory } | null>(null);

  const tabs: Array<[Tab, string, any, string?]> = [
    ['boarders', `Boarders (${boarders.length})`, BedDouble],
    ['check', openCheck ? 'Bed check · in progress' : 'Bed checks', ClipboardList, openCheck ? 'amber' : undefined],
    ['leave', `Sick bay & exeats${away.size ? ` (${away.size})` : ''}`, Plane, overdue ? 'red' : undefined],
    ['notes', 'Welfare notes', NotebookPen],
  ];

  if (boardersQ.isLoading) return <p className="flex items-center gap-2 text-sm text-slate-600"><Loader2 size={16} className="animate-spin" /> Loading {hostel.name}…</p>;
  if (boardersQ.error) return <p className="text-sm text-red-700">{(boardersQ.error as Error).message}</p>;

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <div role="tablist" aria-label={`${hostel.name} sections`} className="inline-flex gap-1 rounded-xl bg-slate-100 p-1 min-w-max">
          {tabs.map(([id, label, Icon, tone]) => (
            <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 min-h-[40px] px-3 rounded-lg text-sm font-medium whitespace-nowrap ${tab === id ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-gray-900'}`}>
              <Icon size={15} aria-hidden="true" /> {label}
              {tone && <span className={`h-2 w-2 rounded-full ${tone === 'red' ? 'bg-rose-500' : 'bg-amber-500'}`} aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>

      {tab === 'boarders' && <BoardersTab hostel={hostel} boarders={boarders} away={away} onAction={setDialog} />}
      {tab === 'check' && <BedChecksTab hostel={hostel} boarders={boarders} leave={leave} checks={checksQ.data ?? []} loading={checksQ.isLoading} actor={actor} />}
      {tab === 'leave' && <LeaveTab hostel={hostel} leave={leave} boarders={boarders} actor={actor} onAdd={(learner, leaveKind) => setDialog({ kind: 'leave', learner, leaveKind })} />}
      {tab === 'notes' && <NotesTab hostel={hostel} boarders={boarders} onAdd={(learner, category) => setDialog({ kind: 'note', learner, category })} />}

      {dialog?.kind === 'leave' && <LeaveDialog learner={dialog.learner} initialKind={dialog.leaveKind ?? 'sickbay'} actor={actor} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'note' && <NoteDialog learner={dialog.learner} initialCategory={dialog.category ?? 'other'} actor={actor} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'sms' && <SmsDialog learner={dialog.learner} actor={actor} onClose={() => setDialog(null)} />}
    </div>
  );
}

// ==================== BOARDERS ====================

function BoardersTab({ hostel, boarders, away, onAction }: {
  hostel: Hostel; boarders: Boarder[]; away: Map<string, BoardingLeave>;
  onAction: (d: { kind: 'leave' | 'note' | 'sms'; learner: Boarder; leaveKind?: LeaveKind; category?: WelfareCategory }) => void;
}) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [beds, setBeds] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const rows = boarders.map(b => ({ ...b, bedNumber: editing && b.id in beds ? beds[b.id] : b.bedNumber }));
  const dupes = duplicateBeds(rows);

  if (!boarders.length) return <p className="text-sm text-slate-600">No boarders in {hostel.name} yet. Boarders are placed here at admission or from the class lists (Boarding).</p>;

  const save = async () => {
    setSaving(true);
    try {
      const changes = Object.fromEntries(Object.entries(beds).filter(([id, v]) => (boarders.find(b => b.id === id)?.bedNumber ?? '') !== v));
      await saveBedNumbers(changes);
      await qc.invalidateQueries({ queryKey: [...CARE_KEY, hostel.id] });
      toast.success('Bed numbers saved.');
      setEditing(false); setBeds({});
    } catch (e) { toast.error((e as Error).message); } finally { setSaving(false); }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {!editing ? (
          <button type="button" onClick={() => setEditing(true)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm hover:bg-slate-50">Edit bed numbers</button>
        ) : (
          <>
            <button type="button" onClick={save} disabled={saving || dupes.size > 0} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm text-white disabled:opacity-50">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save bed numbers
            </button>
            <button type="button" onClick={() => { setEditing(false); setBeds({}); }} className="text-sm text-slate-600 underline">Cancel</button>
          </>
        )}
        {dupes.size > 0 && <span className="text-xs text-rose-700">Bed {[...dupes.keys()].join(', ')} is given to more than one boarder.</span>}
      </div>
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-600">
            <tr><th className="px-3 py-2">Bed</th><th className="px-3 py-2">Boarder</th><th className="px-3 py-2">Guardian</th><th className="px-3 py-2">Now</th><th className="px-3 py-2 text-right">Actions</th></tr>
          </thead>
          <tbody>
            {rows.map(b => {
              const a = away.get(b.id);
              const health = [b.medicalNotes, ...(b.allergies ?? []).map(x => `Allergy: ${x}`)].filter(Boolean).join(' · ');
              return (
                <tr key={b.id} className="border-t border-slate-100 align-top">
                  <td className="px-3 py-2 w-24">
                    {editing ? (
                      <input aria-label={`Bed for ${b.fullName}`} value={b.bedNumber ?? ''} onChange={e => setBeds(prev => ({ ...prev, [b.id]: e.target.value }))}
                        className="w-20 rounded border border-slate-200 px-2 py-1 text-sm" placeholder="e.g. 14" />
                    ) : <span className="font-mono text-slate-800">{b.bedNumber || '—'}</span>}
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-medium text-gray-900">{b.fullName}</div>
                    <div className="text-xs text-slate-500">{b.className}{b.studentId ? ` · ${b.studentId}` : ''}</div>
                    {health && <div className="mt-0.5 flex items-center gap-1 text-xs text-rose-700"><HeartPulse size={12} /> {health}</div>}
                  </td>
                  <td className="px-3 py-2 text-xs text-slate-600">{b.guardian || '—'}<div>{b.guardianPhone || 'no phone'}</div></td>
                  <td className="px-3 py-2 text-xs">
                    {a ? <span className={`rounded px-1.5 py-0.5 ${isOverdue(a, new Date()) ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>
                      {a.kind === 'exeat' ? (isOverdue(a, new Date()) ? 'Exeat overdue' : 'On exeat') : 'Sick bay'}
                    </span> : <span className="text-slate-400">In hostel</span>}
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    <button type="button" onClick={() => onAction({ kind: 'leave', learner: b, leaveKind: 'sickbay' })} disabled={!!a} className="rounded px-2 py-1 text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-40">Sick bay</button>
                    <button type="button" onClick={() => onAction({ kind: 'leave', learner: b, leaveKind: 'exeat' })} disabled={!!a} className="rounded px-2 py-1 text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-40">Exeat</button>
                    <button type="button" onClick={() => onAction({ kind: 'note', learner: b })} className="rounded px-2 py-1 text-xs text-slate-700 hover:bg-slate-100">Note</button>
                    <button type="button" onClick={() => onAction({ kind: 'sms', learner: b })} disabled={!b.guardianPhone} title={b.guardianPhone ? 'SMS the guardian' : 'No guardian phone'} className="rounded px-2 py-1 text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-40">SMS</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ==================== BED CHECKS ====================

function BedChecksTab({ hostel, boarders, leave, checks, loading, actor }: {
  hostel: Hostel; boarders: Boarder[]; leave: BoardingLeave[]; checks: BedCheck[]; loading: boolean; actor: Actor;
}) {
  const qc = useQueryClient();
  const [starting, setStarting] = useState(false);
  const open = checks.find(c => c.status === 'open');
  const done = checks.filter(c => c.status === 'done');
  const repeaters = repeatAbsentees(checks);
  const refresh = () => qc.invalidateQueries({ queryKey: [...CARE_KEY, hostel.id] });

  const start = async () => {
    setStarting(true);
    try { await startBedCheck(hostel, boarders, leave, actor); await refresh(); }
    catch (e) { toast.error((e as Error).message); } finally { setStarting(false); }
  };

  if (loading) return <p className="flex items-center gap-2 text-sm text-slate-600"><Loader2 size={14} className="animate-spin" /> Loading bed checks…</p>;
  if (open) return <BedCheckRunner check={open} boarders={boarders} onDone={refresh} />;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-700">
          Start a bed check whenever you walk the hostel. The time is recorded to the minute, so checks can't be predicted.
          Boarders in the sick bay or on exeat are already marked <b>Excused</b>.
        </p>
        <button type="button" onClick={start} disabled={starting || !boarders.length} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          {starting ? <Loader2 size={16} className="animate-spin" /> : <ClipboardList size={16} />} Start bed check now
        </button>
      </div>

      {repeaters.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
          <p className="font-medium text-amber-900">Absent again and again (last 5 checks)</p>
          <ul className="mt-1 text-amber-900">{repeaters.map(r => <li key={r.learnerId}>{r.name}: absent in {r.absent} of {r.checks} checks</li>)}</ul>
        </div>
      )}

      <div className="space-y-2">
        <h4 className="text-sm font-semibold text-gray-900">Past bed checks</h4>
        {done.length === 0 ? <p className="text-sm text-slate-600">No bed checks yet.</p> : done.slice(0, 30).map(c => <PastCheck key={c.id} check={c} onChanged={refresh} />)}
      </div>
    </div>
  );
}

function PastCheck({ check, onChanged }: { check: BedCheck; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const n = countCheck(check);
  const absent = Object.entries(check.entries).filter(([, e]) => e.status === 'absent');
  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <button type="button" onClick={() => setOpen(o => !o)} className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50">
        <span><b>{when(check.startedAt)}</b> <span className="text-slate-500">by {check.byName}{check.byRole ? ` (${check.byRole})` : ''}</span></span>
        <span className="text-xs">
          {n.inBed} in bed · {n.excused} excused · <span className={n.absent ? 'font-medium text-rose-700' : ''}>{n.absent} absent</span>
          {n.stillMissing > 0 && <span className="ml-1 rounded bg-rose-100 px-1.5 py-0.5 text-rose-800">{n.stillMissing} not found</span>}
        </span>
      </button>
      {open && (
        <div className="border-t border-slate-100 px-3 py-2 text-sm space-y-2">
          {absent.length === 0 ? <p className="text-slate-600">Everyone was in bed or excused.</p> : absent.map(([id, e]) => (
            <FollowUpRow key={id} check={check} learnerId={id} name={check.names[id] ?? id} entry={e} onChanged={onChanged} />
          ))}
        </div>
      )}
    </div>
  );
}

function FollowUpRow({ check, learnerId, name, entry, onChanged }: { check: BedCheck; learnerId: string; name: string; entry: BedEntry; onChanged: () => void }) {
  const [text, setText] = useState(entry.followUp ?? '');
  const [busy, setBusy] = useState(false);
  const save = async (found: boolean) => {
    setBusy(true);
    try { await recordFollowUp(check, learnerId, text, found); onChanged(); toast.success(found ? `${name} marked found.` : 'Saved.'); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="min-w-[140px] font-medium text-gray-900">{name}</span>
      {entry.found ? <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-800">Found</span> : <span className="rounded bg-rose-100 px-1.5 py-0.5 text-xs text-rose-800">Not found</span>}
      <input value={text} onChange={e => setText(e.target.value)} placeholder="What happened? (e.g. found in the library)" aria-label={`Follow-up for ${name}`}
        className="flex-1 min-w-[200px] rounded border border-slate-200 px-2 py-1 text-xs" />
      <button type="button" disabled={busy} onClick={() => save(true)} className="rounded border border-emerald-300 px-2 py-1 text-xs text-emerald-800 hover:bg-emerald-50">Found</button>
      <button type="button" disabled={busy} onClick={() => save(false)} className="rounded border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50">Still missing</button>
    </div>
  );
}

const STATUS_BTN: Array<[BedStatus, string, string]> = [
  ['in', 'In bed', 'bg-emerald-600 text-white'],
  ['absent', 'Absent', 'bg-rose-600 text-white'],
  ['excused', 'Excused', 'bg-slate-600 text-white'],
];
const EXCUSE_REASONS = ['Sick bay', 'Exeat', 'School trip', 'Clinic / hospital', 'Other'];

function BedCheckRunner({ check, boarders, onDone }: { check: BedCheck; boarders: Boarder[]; onDone: () => void }) {
  const [entries, setEntries] = useState<Record<string, BedEntry>>(check.entries);
  const [finishing, setFinishing] = useState(false);
  const [saved, setSaved] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Boarders in the check (the list when it started), in bed order.
  const rows = useMemo(() => {
    const byId = new Map(boarders.map(b => [b.id, b]));
    return bedOrder(Object.keys(check.names).map(id => byId.get(id) ?? ({ id, fullName: check.names[id], hostelId: check.hostelId } as Boarder)));
  }, [boarders, check]);
  const n = countCheck({ entries, names: check.names });

  // Save the marks a moment after each change, so a dropped phone loses nothing.
  useEffect(() => {
    if (saved) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      saveBedCheckEntries(check, entries).then(() => setSaved(true)).catch(e => toast.error((e as Error).message));
    }, 800);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [entries, saved, check]);

  const mark = (id: string, status: BedStatus, reason?: string) => {
    setEntries(prev => ({ ...prev, [id]: status === 'excused' ? { status, reason: reason ?? prev[id]?.reason ?? 'Other' } : { status } }));
    setSaved(false);
  };

  const finish = async () => {
    setFinishing(true);
    try {
      await finishBedCheck(check, entries);
      toast.success(n.absent ? `Bed check finished: ${n.absent} absent. Follow them up below.` : 'Bed check finished: everyone accounted for.');
      onDone();
    } catch (e) { toast.error((e as Error).message); } finally { setFinishing(false); }
  };

  // On opening: if someone else finished this check meanwhile, show the history instead.
  useEffect(() => {
    getBedCheck(check.hostelId, check.id).then(c => { if (c && c.status === 'done') onDone(); }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [check.id]);

  return (
    <div className="space-y-3">
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm">
        <span><b>Bed check started {when(check.startedAt)}</b> by {check.byName}</span>
        <span className="text-xs text-blue-900">{n.inBed} in · {n.absent} absent · {n.excused} excused · <b>{n.unmarked} to go</b> {saved ? '' : '· saving…'}</span>
      </div>
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {rows.map(b => {
          const e = entries[b.id];
          return (
            <li key={b.id} className={`flex flex-wrap items-center gap-2 px-3 py-2 ${!e ? 'bg-yellow-50/40' : ''}`}>
              <span className="w-12 font-mono text-sm text-slate-600">{b.bedNumber || '—'}</span>
              <span className="flex-1 min-w-[150px] text-sm font-medium text-gray-900">{b.fullName}</span>
              <div className="flex gap-1" role="group" aria-label={`Bed check for ${b.fullName}`}>
                {STATUS_BTN.map(([s, label, on]) => (
                  <button key={s} type="button" aria-pressed={e?.status === s} onClick={() => mark(b.id, s)}
                    className={`rounded-lg px-3 py-2 text-sm min-w-[72px] ${e?.status === s ? on : 'border border-slate-200 bg-white text-slate-700'}`}>{label}</button>
                ))}
              </div>
              {e?.status === 'excused' && (
                <select aria-label={`Reason ${b.fullName} is excused`} value={e.reason ?? 'Other'} onChange={ev => mark(b.id, 'excused', ev.target.value)} className="rounded border border-slate-200 px-2 py-1.5 text-xs">
                  {[...new Set([...(e.reason ? [e.reason] : []), ...EXCUSE_REASONS])].map(r => <option key={r}>{r}</option>)}
                </select>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={finish} disabled={finishing || n.unmarked > 0} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
        {finishing ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
        {n.unmarked > 0 ? `Finish (${n.unmarked} still to mark)` : 'Finish bed check'}
      </button>
    </div>
  );
}

// ==================== SICK BAY AND EXEATS ====================

function LeaveTab({ hostel, leave, boarders, actor, onAdd }: { hostel: Hostel; leave: BoardingLeave[]; boarders: Boarder[]; actor: Actor; onAdd: (b: Boarder, k: LeaveKind) => void }) {
  const qc = useQueryClient();
  const [pick, setPick] = useState('');
  const now = new Date();
  const awayList = leave.filter(l => !l.returnedAt);
  const back = leave.filter(l => l.returnedAt).slice(0, 20);
  const done = async (l: BoardingLeave) => {
    try { await markReturned(l, actor); await qc.invalidateQueries({ queryKey: [...CARE_KEY, hostel.id] }); toast.success(`${l.learnerName} is back.`); }
    catch (e) { toast.error((e as Error).message); }
  };
  const chosen = boarders.find(b => b.id === pick);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <label className="text-sm"><span className="block text-xs text-slate-600">Boarder</span>
          <select value={pick} onChange={e => setPick(e.target.value)} className="mt-1 rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="">Choose…</option>{boarders.map(b => <option key={b.id} value={b.id}>{b.fullName}</option>)}
          </select>
        </label>
        <button type="button" disabled={!chosen} onClick={() => chosen && onAdd(chosen, 'sickbay')} className="rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">Sick bay</button>
        <button type="button" disabled={!chosen} onClick={() => chosen && onAdd(chosen, 'exeat')} className="rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">Exeat</button>
      </div>
      <div>
        <h4 className="mb-2 text-sm font-semibold text-gray-900">Away now</h4>
        {awayList.length === 0 ? <p className="text-sm text-slate-600">Nobody is in the sick bay or on exeat.</p> : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
            {awayList.map(l => (
              <li key={l.id} className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm ${isOverdue(l, now) ? 'bg-rose-50' : ''}`}>
                <span>
                  <b>{l.learnerName}</b> · {LEAVE_LABEL[l.kind]} since {when(l.from)}{l.until ? ` · back by ${when(l.until)}` : ''}
                  {l.reason && <span className="text-slate-600"> · {l.reason}</span>}
                  {isOverdue(l, now) && <span className="ml-2 inline-flex items-center gap-1 text-rose-700"><AlertTriangle size={13} /> overdue</span>}
                </span>
                <button type="button" onClick={() => done(l)} className="rounded-lg border border-emerald-300 px-3 py-1 text-xs text-emerald-800 hover:bg-emerald-50">Back in hostel</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {back.length > 0 && (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-gray-900">Recently back</h4>
          <ul className="text-xs text-slate-600 space-y-1">
            {back.map(l => <li key={l.id}>{l.learnerName} · {LEAVE_LABEL[l.kind]} {when(l.from)} → back {when(l.returnedAt)}{l.returnedByName ? ` (${l.returnedByName})` : ''}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

// ==================== WELFARE NOTES ====================

function NotesTab({ hostel, boarders, onAdd }: { hostel: Hostel; boarders: Boarder[]; onAdd: (b: Boarder, c?: WelfareCategory) => void }) {
  const q = useQuery({ queryKey: [...CARE_KEY, hostel.id, 'notes'], queryFn: () => listWelfareNotes(hostel.id) });
  const [pick, setPick] = useState('');
  const [filter, setFilter] = useState('');
  const chosen = boarders.find(b => b.id === pick);
  const notes = (q.data ?? []).filter(n => !filter || n.learnerId === filter);
  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-600">Private: only this hostel's tutor, the Boarding Master and Assistant, and the admin can read these. Guidance officers see referrals.</p>
      <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <label className="text-sm"><span className="block text-xs text-slate-600">Boarder</span>
          <select value={pick} onChange={e => setPick(e.target.value)} className="mt-1 rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="">Choose…</option>{boarders.map(b => <option key={b.id} value={b.id}>{b.fullName}</option>)}
          </select>
        </label>
        <button type="button" disabled={!chosen} onClick={() => chosen && onAdd(chosen)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">Add note</button>
        <button type="button" disabled={!chosen} onClick={() => chosen && onAdd(chosen, 'referral')} className="rounded-lg border border-blue-200 px-3 py-2 text-sm text-blue-700 disabled:opacity-40">Refer to guidance</button>
        <label className="ml-auto text-sm"><span className="block text-xs text-slate-600">Show</span>
          <select value={filter} onChange={e => setFilter(e.target.value)} className="mt-1 rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="">All boarders</option>{boarders.map(b => <option key={b.id} value={b.id}>{b.fullName}</option>)}
          </select>
        </label>
      </div>
      {q.isLoading ? <p className="text-sm text-slate-600">Loading notes…</p> : q.error ? <p className="text-sm text-red-700">{(q.error as Error).message}</p> : notes.length === 0 ? <p className="text-sm text-slate-600">No notes yet.</p> : (
        <ul className="space-y-2">
          {notes.map(n => (
            <li key={n.id} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span><b className="text-gray-900">{n.learnerName}</b> · <span className={n.category === 'referral' ? 'text-blue-700' : ''}>{WELFARE_LABEL[n.category] ?? n.category}</span></span>
                <span>{when(n.at)} · {n.byName}</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-slate-800">{n.text}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ==================== DIALOGS ====================

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function LeaveDialog({ learner, initialKind, actor, onClose }: { learner: Boarder; initialKind: LeaveKind; actor: Actor; onClose: () => void }) {
  const qc = useQueryClient();
  const [kind, setKind] = useState<LeaveKind>(initialKind);
  const [from, setFrom] = useState(localNow());
  const [until, setUntil] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await addLeave({ learner, kind, from, until: until || null, reason }, actor);
      await qc.invalidateQueries({ queryKey: [...CARE_KEY, learner.hostelId] });
      toast.success(kind === 'exeat' ? `${learner.fullName}: exeat recorded.` : `${learner.fullName}: in the sick bay.`);
      onClose();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Modal title={`${learner.fullName}: ${kind === 'exeat' ? 'exeat' : 'sick bay'}`} onClose={onClose}>
      <div className="space-y-3 text-sm">
        <div className="flex gap-2" role="group" aria-label="Kind">
          {(['sickbay', 'exeat'] as const).map(k => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`flex-1 rounded-lg border px-3 py-2 ${kind === k ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200'}`}>{LEAVE_LABEL[k]}</button>
          ))}
        </div>
        <label className="block"><span className="text-slate-700">{kind === 'exeat' ? 'Leaves' : 'Went to sick bay'}</span>
          <input type="datetime-local" value={from} onChange={e => setFrom(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" /></label>
        {kind === 'exeat' && (
          <label className="block"><span className="text-slate-700">Must be back by</span>
            <input type="datetime-local" value={until} onChange={e => setUntil(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" /></label>
        )}
        <label className="block"><span className="text-slate-700">{kind === 'exeat' ? 'Reason (and who collects)' : 'What is wrong (optional)'}</span>
          <input value={reason} onChange={e => setReason(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" placeholder={kind === 'exeat' ? 'e.g. Funeral; collected by uncle' : 'e.g. Fever'} /></label>
        <p className="text-xs text-slate-500">While away, {learner.fullName.split(' ')[0]} is marked Excused in bed checks.</p>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">Cancel</button>
        <button type="button" onClick={save} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50">{busy && <Loader2 size={14} className="animate-spin" />} Save</button>
      </div>
    </Modal>
  );
}

function NoteDialog({ learner, initialCategory, actor, onClose }: { learner: Boarder; initialCategory: WelfareCategory; actor: Actor; onClose: () => void }) {
  const qc = useQueryClient();
  const [category, setCategory] = useState<WelfareCategory>(initialCategory);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await addWelfareNote({ learner, category, text }, actor);
      await qc.invalidateQueries({ queryKey: [...CARE_KEY, learner.hostelId, 'notes'] });
      toast.success(category === 'referral' ? `${learner.fullName} referred to guidance.` : 'Note saved.');
      onClose();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Modal title={category === 'referral' ? `Refer ${learner.fullName} to guidance` : `Note on ${learner.fullName}`} onClose={onClose}>
      <div className="space-y-3 text-sm">
        <label className="block"><span className="text-slate-700">About</span>
          <select value={category} onChange={e => setCategory(e.target.value as WelfareCategory)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2">
            {(Object.keys(WELFARE_LABEL) as WelfareCategory[]).map(c => <option key={c} value={c}>{WELFARE_LABEL[c]}</option>)}
          </select></label>
        <label className="block"><span className="text-slate-700">{category === 'referral' ? 'Why (the guidance officer will read this)' : 'Note'}</span>
          <textarea value={text} onChange={e => setText(e.target.value)} rows={5} maxLength={2000} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" /></label>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">Cancel</button>
        <button type="button" onClick={save} disabled={busy || !text.trim()} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50">{busy && <Loader2 size={14} className="animate-spin" />} Save</button>
      </div>
    </Modal>
  );
}

function SmsDialog({ learner, actor, onClose }: { learner: Boarder; actor: Actor; onClose: () => void }) {
  const [text, setText] = useState(guardianTemplate('general', learner.fullName));
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      const r = await sendGuardianSms(learner.id, text, actor);
      if (r.sent) { toast.success(`SMS sent to ${learner.guardian || 'the guardian'}.`); onClose(); }
      else toast.error(`Not sent: ${r.reason || 'unknown reason'}`);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Modal title={`SMS ${learner.guardian || 'guardian'} (${learner.fullName})`} onClose={onClose}>
      <div className="space-y-3 text-sm">
        <p className="text-xs text-slate-600">To {learner.guardianPhone}. Each SMS costs the school credit; send only what the guardian needs to know.</p>
        <div className="flex flex-wrap gap-1.5">
          {([['unwell', 'Unwell'], ['collect', 'Please collect'], ['general', 'Blank']] as const).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setText(guardianTemplate(k, learner.fullName))} className="rounded-full border border-slate-200 px-2.5 py-0.5 text-xs hover:bg-slate-50">{label}</button>
          ))}
        </div>
        <textarea value={text} onChange={e => setText(e.target.value.slice(0, SMS_MAX))} rows={4} aria-label="Message" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
        <p className="text-right text-xs text-slate-500">{text.length}/{SMS_MAX}</p>
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">Cancel</button>
        <button type="button" onClick={send} disabled={busy || !text.trim()} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <MessageSquare size={14} />} Send SMS
        </button>
      </div>
    </Modal>
  );
}
