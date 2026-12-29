// @/components/stores/StockTab.tsx — the stock list: what is in the stores,
// add an item, and record goods received.
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, PackagePlus, Pencil, Plus, Power, Search } from '@/components/icons';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { recordReceipt, saveItem, setItemActive, type Actor } from '@/services/storesService';
import { stockState, stockValue, summarise, todayIso } from '@/services/storesPlan';
import { STORE_DEPARTMENTS, type StoreItem } from '@/types/stores';
import { btnGhost, btnPrimary, ErrorLine, Field, fmtK, inputCls, StateBadge } from './storesUi';

type Props = { items: StoreItem[]; loading: boolean; actor: Actor };

export function StockTab({ items, loading, actor }: Props) {
  const qc = useQueryClient();
  const [dept, setDept] = useState('all');
  const [search, setSearch] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [editing, setEditing] = useState<StoreItem | 'new' | null>(null);
  const [receiving, setReceiving] = useState<StoreItem | null>(null);
  const [error, setError] = useState('');

  const refresh = () => qc.invalidateQueries({ queryKey: ['stores'] });
  const sum = useMemo(() => summarise(items), [items]);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(i => (dept === 'all' || i.department === dept) && (!q || i.name.toLowerCase().includes(q)) && (!onlyLow || ['low', 'out'].includes(stockState(i))));
  }, [items, dept, search, onlyLow]);

  const toggle = async (i: StoreItem) => {
    setError('');
    try {
      await setItemActive(i.id, !i.active, actor);
      await refresh();
    } catch (e: any) {
      setError(e?.message || 'Could not update the item.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ['Items', String(sum.count)],
          ['Stock value', fmtK(sum.totalValue)],
          ['Running low', String(sum.low)],
          ['Out of stock', String(sum.out)],
        ].map(([k, v]) => (
          <div key={k} className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-600">{k}</p>
            <p className="text-xl font-semibold text-gray-900 mt-1">{v}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input aria-label="Search items" className={`${inputCls} pl-8`} placeholder="Search items…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select aria-label="Department" className={`${inputCls} sm:!w-56`} value={dept} onChange={e => setDept(e.target.value)}>
          <option value="all">All departments</option>
          {STORE_DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <label className="flex items-center gap-1.5 text-xs text-slate-700">
          <input type="checkbox" checked={onlyLow} onChange={e => setOnlyLow(e.target.checked)} /> Low or out only
        </label>
        <button className={`${btnPrimary} sm:ml-auto`} onClick={() => setEditing('new')}><Plus size={14} /> Add item</button>
      </div>

      <ErrorLine message={error} />

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr>
              <th className="text-left px-3 py-2">Item</th>
              <th className="text-left px-3 py-2">Department</th>
              <th className="text-right px-3 py-2">On hand</th>
              <th className="text-right px-3 py-2">Price</th>
              <th className="text-right px-3 py-2">Value</th>
              <th className="text-left px-3 py-2">Status</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-600"><Loader2 size={16} className="animate-spin inline mr-2" />Loading…</td></tr>}
            {!loading && shown.length === 0 && (
              <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-600">{items.length === 0 ? 'No items yet. Add the first item, then record the stock you received.' : 'Nothing matches.'}</td></tr>
            )}
            {shown.map(i => (
              <tr key={i.id} className={`border-t border-slate-100 ${i.active ? '' : 'opacity-50'}`}>
                <td className="px-3 py-2 font-medium text-gray-900">{i.name}</td>
                <td className="px-3 py-2 text-slate-700">{i.department}</td>
                <td className="px-3 py-2 text-right tabular-nums">{i.onHand} <span className="text-slate-500 text-xs">{i.unit}</span></td>
                <td className="px-3 py-2 text-right tabular-nums">{i.lastPrice ? fmtK(i.lastPrice) : '—'}</td>
                <td className="px-3 py-2 text-right tabular-nums">{fmtK(stockValue(i))}</td>
                <td className="px-3 py-2"><StateBadge state={stockState(i)} /></td>
                <td className="px-3 py-2">
                  <div className="flex gap-1.5 justify-end">
                    <button className={btnGhost} disabled={!i.active} onClick={() => setReceiving(i)} aria-label={`Receive ${i.name}`}><PackagePlus size={13} /> Receive</button>
                    <button className={btnGhost} onClick={() => setEditing(i)} aria-label={`Edit ${i.name}`}><Pencil size={13} /></button>
                    <button className={btnGhost} onClick={() => toggle(i)} aria-label={`${i.active ? 'Switch off' : 'Switch on'} ${i.name}`}><Power size={13} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && <ItemDialog item={editing === 'new' ? null : editing} items={items} actor={actor} onClose={() => setEditing(null)} onSaved={refresh} />}
      {receiving && <ReceiveDialog item={receiving} actor={actor} onClose={() => setReceiving(null)} onSaved={refresh} />}
    </div>
  );
}

function ItemDialog({ item, items, actor, onClose, onSaved }: { item: StoreItem | null; items: StoreItem[]; actor: Actor; onClose: () => void; onSaved: () => Promise<unknown> }) {
  const [f, setF] = useState({
    name: item?.name ?? '', unit: item?.unit ?? '', department: item?.department ?? '', code: item?.code ?? '', location: item?.location ?? '',
    minLevel: String(item?.minLevel || ''), reorderLevel: String(item?.reorderLevel || ''), maxLevel: String(item?.maxLevel || ''),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(p => ({ ...p, [k]: e.target.value }));

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await saveItem(f, items, actor, item?.id);
      await onSaved();
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Could not save the item.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? 'Edit item' : 'Add item'}</DialogTitle>
          <DialogDescription>One item is one sheet of the stores ledger. The balance starts at 0; record the stock you have as a receipt.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Field label="Item name"><input className={inputCls} value={f.name} onChange={set('name')} placeholder="e.g. Mealie meal" /></Field></div>
          <Field label="Counted in"><input className={inputCls} value={f.unit} onChange={set('unit')} placeholder="bags, litres, pieces…" /></Field>
          <Field label="Department">
            <select className={inputCls} value={f.department} onChange={set('department')}>
              <option value="">Choose…</option>
              {STORE_DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="Stock code (optional)"><input className={inputCls} value={f.code} onChange={set('code')} /></Field>
          <Field label="Location (optional)"><input className={inputCls} value={f.location} onChange={set('location')} placeholder="e.g. Main store" /></Field>
          <Field label="Minimum"><input className={inputCls} inputMode="decimal" value={f.minLevel} onChange={set('minLevel')} /></Field>
          <Field label="Reorder at" hint="Shows “running low” at or under this."><input className={inputCls} inputMode="decimal" value={f.reorderLevel} onChange={set('reorderLevel')} /></Field>
          <Field label="Maximum"><input className={inputCls} inputMode="decimal" value={f.maxLevel} onChange={set('maxLevel')} /></Field>
        </div>
        <ErrorLine message={error} />
        <div className="flex justify-end gap-2">
          <button className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} onClick={save} disabled={busy}>{busy && <Loader2 size={14} className="animate-spin" />} Save</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ReceiveDialog({ item, actor, onClose, onSaved }: { item: StoreItem; actor: Actor; onClose: () => void; onSaved: () => Promise<unknown> }) {
  const [f, setF] = useState({ quantity: '', unitPrice: item.lastPrice ? String(item.lastPrice) : '', date: todayIso(), grvNumber: '', lpoNumber: '', supplier: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(p => ({ ...p, [k]: e.target.value }));

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await recordReceipt({ itemId: item.id, ...f }, actor);
      await onSaved();
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Could not record the receipt.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Receive stock — {item.name}</DialogTitle>
          <DialogDescription>Now {item.onHand} {item.unit} in stock. This adds a Receipt line to the ledger; it cannot be edited afterwards.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Quantity (${item.unit})`}><input className={inputCls} inputMode="decimal" value={f.quantity} onChange={set('quantity')} autoFocus /></Field>
          <Field label="Price per unit (K)" hint="0 if it was donated."><input className={inputCls} inputMode="decimal" value={f.unitPrice} onChange={set('unitPrice')} /></Field>
          <Field label="Date received"><input className={inputCls} type="date" max={todayIso()} value={f.date} onChange={set('date')} /></Field>
          <Field label="GRV number"><input className={inputCls} value={f.grvNumber} onChange={set('grvNumber')} /></Field>
          <Field label="LPO number"><input className={inputCls} value={f.lpoNumber} onChange={set('lpoNumber')} /></Field>
          <Field label="Supplier"><input className={inputCls} value={f.supplier} onChange={set('supplier')} /></Field>
          <div className="col-span-2"><Field label="Note (optional)"><input className={inputCls} value={f.note} onChange={set('note')} /></Field></div>
        </div>
        <ErrorLine message={error} />
        <div className="flex justify-end gap-2">
          <button className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} onClick={save} disabled={busy}>{busy && <Loader2 size={14} className="animate-spin" />} Record receipt</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
