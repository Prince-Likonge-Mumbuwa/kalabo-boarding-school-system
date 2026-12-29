// @/components/stores/LedgerTab.tsx — one item's ledger sheet, the way the
// paper "Stores Ledger Sheet" reads, with print and Excel (CSV) export.
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Download, Loader2, Printer } from '@/components/icons';
import { listMovements } from '@/services/storesService';
import { buildLedger, ledgerDate, ledgerMismatch } from '@/services/storesPlan';
import { downloadLedgerCsv, printLedger } from '@/services/storesExport';
import { STORE_DEPARTMENTS, type StoreItem } from '@/types/stores';
import { btnGhost, ErrorLine, fmtK, inputCls } from './storesUi';

export function LedgerTab({ items }: { items: StoreItem[] }) {
  const [dept, setDept] = useState('all');
  const [itemId, setItemId] = useState('');
  const [note, setNote] = useState('');
  const list = useMemo(() => items.filter(i => dept === 'all' || i.department === dept), [items, dept]);
  const item = items.find(i => i.id === itemId);
  const q = useQuery({ queryKey: ['stores', 'ledger', itemId], queryFn: () => listMovements(itemId), enabled: !!itemId });
  const ledger = useMemo(() => buildLedger(q.data ?? []), [q.data]);
  const mismatch = !!item && q.isSuccess && ledgerMismatch(item, ledger.closing);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <select aria-label="Department" className={`${inputCls} w-auto`} value={dept} onChange={e => { setDept(e.target.value); setItemId(''); }}>
          <option value="all">All departments</option>
          {STORE_DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select aria-label="Item" className={`${inputCls} w-auto min-w-[220px]`} value={itemId} onChange={e => setItemId(e.target.value)}>
          <option value="">Choose an item…</option>
          {list.map(i => <option key={i.id} value={i.id}>{i.name}{dept === 'all' ? ` — ${i.department}` : ''}</option>)}
        </select>
        {item && (
          <>
            <button className={btnGhost} onClick={() => downloadLedgerCsv(item, ledger.rows)} disabled={!ledger.rows.length}><Download size={13} /> Excel (CSV)</button>
            <button className={btnGhost} onClick={() => setNote(printLedger(item, ledger.rows) ? '' : 'Your browser blocked the print window. Allow pop-ups for this site and try again.')} disabled={!ledger.rows.length}><Printer size={13} /> Print</button>
          </>
        )}
      </div>
      <ErrorLine message={note} />

      {!item && <p className="text-sm text-slate-600">Choose an item to see its ledger sheet.</p>}

      {item && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <span className="font-semibold text-gray-900">{item.name}</span>
            <span className="text-slate-700">Unit: {item.unit}</span>
            <span className="text-slate-700">{item.department}</span>
            <span className="text-slate-700">On hand: <b>{item.onHand}</b></span>
            <span className="text-slate-700">Value: {fmtK(item.onHand * item.lastPrice)}</span>
          </div>
          {mismatch && (
            <p role="alert" className="px-4 py-2 text-xs text-amber-900 bg-amber-50 border-b border-amber-200 flex items-center gap-1.5">
              <AlertTriangle size={14} /> The ledger adds up to {ledger.closing} but the item says {item.onHand}. Tell the administrator before recording anything else.
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="text-left px-3 py-2">Date</th>
                  <th className="text-left px-3 py-2">GRV / Requisition</th>
                  <th className="text-left px-3 py-2">LPO</th>
                  <th className="text-right px-3 py-2">Receipt</th>
                  <th className="text-right px-3 py-2">Issue</th>
                  <th className="text-right px-3 py-2">Balance</th>
                  <th className="text-right px-3 py-2">Price (K)</th>
                  <th className="text-right px-3 py-2">Value (K)</th>
                  <th className="text-left px-3 py-2">Details</th>
                </tr>
              </thead>
              <tbody>
                {q.isLoading && <tr><td colSpan={9} className="px-3 py-6 text-center text-slate-600"><Loader2 size={16} className="animate-spin inline mr-2" />Loading…</td></tr>}
                {q.isError && <tr><td colSpan={9} className="px-3 py-6 text-center text-red-700">Could not load this ledger.</td></tr>}
                {q.isSuccess && ledger.rows.length === 0 && <tr><td colSpan={9} className="px-3 py-6 text-center text-slate-600">No entries yet. Record goods received on the Stock tab.</td></tr>}
                {ledger.rows.map(r => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="px-3 py-1.5 whitespace-nowrap">{ledgerDate(r.date)}</td>
                    <td className="px-3 py-1.5">{r.grv}</td>
                    <td className="px-3 py-1.5">{r.lpo}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-emerald-700">{r.receipt ?? ''}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-red-700">{r.issue ?? ''}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums font-medium">{r.balance}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{r.price || ''}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{r.value ?? ''}</td>
                    <td className="px-3 py-1.5 text-slate-700">{r.note}</td>
                  </tr>
                ))}
              </tbody>
              {ledger.rows.length > 0 && (
                <tfoot className="bg-slate-50 font-medium text-sm">
                  <tr className="border-t border-slate-200">
                    <td className="px-3 py-2" colSpan={3}>Totals</td>
                    <td className="px-3 py-2 text-right tabular-nums">{ledger.totalReceipts}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{ledger.totalIssues}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{ledger.closing}</td>
                    <td colSpan={3} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
