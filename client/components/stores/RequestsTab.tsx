// @/components/stores/RequestsTab.tsx — stores requisitions.
//
//   anyone      asks for stock            (waits for approval)
//   Head/Deputy approves or turns down    (admin)
//   stores officer issues what is approved
import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, PackageCheck, Plus, X } from '@/components/icons';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  cancelRequisition, createRequisition, decideRequisition, issueRequisition, listAllRequisitions, listMyRequisitions, type Actor,
} from '@/services/storesService';
import { STATUS_LABEL } from '@/services/storesPlan';
import type { RequisitionKind, RequisitionStatus, StoreItem, StoreRequisition } from '@/types/stores';
import { btnGhost, btnPrimary, ErrorLine, Field, fmtDate, inputCls } from './storesUi';

export type StoresRole = 'admin' | 'officer' | 'requester';

const STATUS_CLS: Record<RequisitionStatus, string> = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-blue-100 text-blue-800',
  rejected: 'bg-red-100 text-red-800',
  issued: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-slate-200 text-slate-700',
};

export function RequestsTab({ role, items, actor }: { role: StoresRole; items: StoreItem[]; actor: Actor }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['stores', 'requisitions', role === 'requester' ? actor.uid : 'all'],
    queryFn: () => (role === 'requester' ? listMyRequisitions(actor.uid) : listAllRequisitions()),
  });
  const [filter, setFilter] = useState<'open' | 'all'>('open');
  const [creating, setCreating] = useState(false);
  const [rejecting, setRejecting] = useState<StoreRequisition | null>(null);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const all = q.data ?? [];
  const rows = useMemo(() => (filter === 'all' ? all : all.filter(r => r.status === 'pending' || r.status === 'approved')), [all, filter]);
  const refresh = () => qc.invalidateQueries({ queryKey: ['stores'] });

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusyId(id);
    setError('');
    try {
      await fn();
      await refresh();
    } catch (e: any) {
      setError(e?.message || 'That did not work.');
    } finally {
      setBusyId('');
    }
  };

  const hint =
    role === 'admin' ? 'Requests wait here for you to approve or turn down. The stores officer issues what you approve.'
      : role === 'officer' ? 'Issue what the Head or Deputy has approved. Stock only leaves the stores when you issue it.'
        : 'Ask for stock here. The Head or Deputy approves it, then the stores officer hands it over.';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <p className="text-sm text-slate-700 max-w-2xl">{hint}</p>
        <div className="flex items-center gap-2">
          <select aria-label="Show" className={`${inputCls} w-auto`} value={filter} onChange={e => setFilter(e.target.value as 'open' | 'all')}>
            <option value="open">Waiting or approved</option>
            <option value="all">All requests</option>
          </select>
          <button className={btnPrimary} onClick={() => setCreating(true)}><Plus size={14} /> New request</button>
        </div>
      </div>

      <ErrorLine message={error} />

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr>
              <th className="text-left px-3 py-2">No.</th>
              <th className="text-left px-3 py-2">Item</th>
              <th className="text-right px-3 py-2">Qty</th>
              <th className="text-left px-3 py-2">For</th>
              <th className="text-left px-3 py-2">Asked by</th>
              <th className="text-left px-3 py-2">Status</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {q.isLoading && <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-600"><Loader2 size={16} className="animate-spin inline mr-2" />Loading…</td></tr>}
            {!q.isLoading && rows.length === 0 && <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-600">{filter === 'open' ? 'Nothing waiting.' : 'No requests yet.'}</td></tr>}
            {rows.map(r => {
              const busy = busyId === r.id;
              const mine = r.requestedBy === actor.uid;
              return (
                <tr key={r.id} className="border-t border-slate-100 align-top">
                  <td className="px-3 py-2 whitespace-nowrap text-slate-700">{r.number}<div className="text-xs text-slate-500">{fmtDate(r.createdAt)}</div></td>
                  <td className="px-3 py-2 font-medium text-gray-900">{r.itemName}{r.kind === 'writeoff' && <span className="ml-1.5 text-xs text-red-700">write-off</span>}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{r.quantity} <span className="text-xs text-slate-500">{r.unit}</span></td>
                  <td className="px-3 py-2 text-slate-700">{r.requestedFor}<div className="text-xs text-slate-500">{r.purpose}</div></td>
                  <td className="px-3 py-2 text-slate-700">{r.requestedByName}</td>
                  <td className="px-3 py-2">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_CLS[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                    {r.decidedByName && r.status !== 'cancelled' && <div className="text-xs text-slate-500 mt-1">{r.status === 'rejected' ? 'Turned down' : 'Approved'} by {r.decidedByName}</div>}
                    {r.decisionNote && r.status === 'rejected' && <div className="text-xs text-red-700 mt-0.5">“{r.decisionNote}”</div>}
                    {r.status === 'issued' && <div className="text-xs text-slate-500 mt-1">{fmtDate(r.issuedAt)} by {r.issuedByName}</div>}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1.5 justify-end flex-wrap">
                      {role === 'admin' && r.status === 'pending' && (
                        <>
                          <button className={btnPrimary} disabled={busy} onClick={() => act(r.id, () => decideRequisition(r.id, true, actor))} aria-label={`Approve ${r.number}`}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Approve</button>
                          <button className={btnGhost} disabled={busy} onClick={() => setRejecting(r)} aria-label={`Turn down ${r.number}`}><X size={13} /> Turn down</button>
                        </>
                      )}
                      {role === 'officer' && r.status === 'approved' && (
                        <button className={btnPrimary} disabled={busy} onClick={() => act(r.id, () => issueRequisition(r.id, actor))} aria-label={`Issue ${r.number}`}>{busy ? <Loader2 size={13} className="animate-spin" /> : <PackageCheck size={13} />} Issue</button>
                      )}
                      {(r.status === 'pending' || r.status === 'approved') && (mine || role === 'admin') && (
                        <button className={btnGhost} disabled={busy} onClick={() => act(r.id, () => cancelRequisition(r.id, actor))} aria-label={`Cancel ${r.number}`}>Cancel</button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {creating && <NewRequestDialog role={role} items={items} actor={actor} onClose={() => setCreating(false)} onSaved={refresh} />}
      {rejecting && (
        <RejectDialog
          r={rejecting}
          onClose={() => setRejecting(null)}
          onConfirm={async note => {
            await decideRequisition(rejecting.id, false, actor, note);
            await refresh();
            setRejecting(null);
          }}
        />
      )}
    </div>
  );
}

function NewRequestDialog({ role, items, actor, onClose, onSaved }: { role: StoresRole; items: StoreItem[]; actor: Actor; onClose: () => void; onSaved: () => Promise<unknown> }) {
  const available = items.filter(i => i.active && i.onHand > 0);
  const [f, setF] = useState({ itemId: '', quantity: '', purpose: '', requestedFor: '', kind: 'issue' as RequisitionKind });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const item = items.find(i => i.id === f.itemId);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(p => ({ ...p, [k]: e.target.value }));

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await createRequisition(f, actor);
      await onSaved();
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Could not send the request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New stores request</DialogTitle>
          <DialogDescription>The Head or Deputy must approve it before the stores officer can issue it.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Field label="Item">
              <select className={inputCls} value={f.itemId} onChange={set('itemId')}>
                <option value="">Choose an item…</option>
                {available.map(i => <option key={i.id} value={i.id}>{i.name} — {i.department} ({i.onHand} {i.unit})</option>)}
              </select>
            </Field>
          </div>
          <Field label={`Quantity${item ? ` (${item.unit})` : ''}`} hint={item ? `${item.onHand} in stock` : undefined}><input className={inputCls} inputMode="decimal" value={f.quantity} onChange={set('quantity')} /></Field>
          <Field label="For (section / class)"><input className={inputCls} value={f.requestedFor} onChange={set('requestedFor')} placeholder={item?.department || 'e.g. Boys hostel'} /></Field>
          <div className="col-span-2"><Field label={f.kind === 'writeoff' ? 'Why is it written off?' : 'What is it for?'}><input className={inputCls} value={f.purpose} onChange={set('purpose')} /></Field></div>
          {role !== 'requester' && (
            <div className="col-span-2">
              <Field label="Type">
                <select className={inputCls} value={f.kind} onChange={set('kind')}>
                  <option value="issue">Issue to a user</option>
                  <option value="writeoff">Write-off (damaged, expired, lost)</option>
                </select>
              </Field>
            </div>
          )}
        </div>
        <ErrorLine message={error} />
        <div className="flex justify-end gap-2">
          <button className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} onClick={save} disabled={busy}>{busy && <Loader2 size={14} className="animate-spin" />} Send request</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function RejectDialog({ r, onClose, onConfirm }: { r: StoreRequisition; onClose: () => void; onConfirm: (note: string) => Promise<void> }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm(note);
    } catch (e: any) {
      setError(e?.message || 'Could not save.');
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Turn down {r.number}?</DialogTitle>
          <DialogDescription>{r.quantity} {r.unit} of {r.itemName} for {r.requestedFor}. The person who asked will see your reason.</DialogDescription>
        </DialogHeader>
        <Field label="Reason"><input className={inputCls} value={note} onChange={e => setNote(e.target.value)} autoFocus /></Field>
        <ErrorLine message={error} />
        <div className="flex justify-end gap-2">
          <button className={btnGhost} onClick={onClose}>Back</button>
          <button className={btnPrimary} onClick={go} disabled={busy}>{busy && <Loader2 size={14} className="animate-spin" />} Turn down</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
