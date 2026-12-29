// @/components/fleet/FuelTab.tsx — fuel drawn on coupons from the school's fuel account.
import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { recordFuel, type Actor } from '@/services/fleetService';
import { consumption, rateLabel, todayIso } from '@/services/fleetPlan';
import type { FleetAsset, FleetFuel } from '@/types/fleet';
import { btnPrimary, ErrorLine, Field, fmtDay, fmtK, inputCls, VoidControl, type FleetRole } from './fleetUi';

export function FuelTab({ asset, fuels, role, actor }: { asset: FleetAsset; fuels: FleetFuel[]; role: FleetRole; actor: Actor }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ date: todayIso(), couponNo: '', litres: '', amount: '', station: '', reading: '', tankFull: false });
  const set = (k: 'date' | 'couponNo' | 'litres' | 'amount' | 'station' | 'reading') => (e: { target: { value: string } }) => setF(p => ({ ...p, [k]: e.target.value }));
  const rows = useMemo(() => [...fuels].sort((a, b) => b.date.localeCompare(a.date)), [fuels]);
  const rates = useMemo(() => consumption(asset, fuels), [asset, fuels]);
  const save = useMutation({
    mutationFn: () => recordFuel({ assetId: asset.id, ...f }, actor),
    onSuccess: () => { setF(p => ({ ...p, couponNo: '', litres: '', amount: '', reading: '', tankFull: false })); qc.invalidateQueries({ queryKey: ['fleet', asset.id] }); },
  });
  const unit = asset.meter;

  return (
    <div className="space-y-4">
      {role === 'officer' && (
        <form className="bg-white border border-slate-200 rounded-2xl p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
          <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={set('date')} /></Field>
          <Field label="Coupon number"><input className={inputCls} value={f.couponNo} onChange={set('couponNo')} /></Field>
          <Field label="Litres received"><input inputMode="decimal" className={inputCls} value={f.litres} onChange={set('litres')} /></Field>
          <Field label="Amount on coupon (K)" hint="Optional"><input inputMode="decimal" className={inputCls} value={f.amount} onChange={set('amount')} /></Field>
          <Field label="Filling station" hint="Optional"><input className={inputCls} value={f.station} onChange={set('station')} /></Field>
          <Field label={`Meter now (${unit})`} hint="Optional; needed to work out consumption"><input inputMode="decimal" className={inputCls} value={f.reading} onChange={set('reading')} /></Field>
          <label className="flex items-center gap-2 text-sm text-slate-800 self-end pb-2">
            <input type="checkbox" checked={f.tankFull} onChange={e => setF(p => ({ ...p, tankFull: e.target.checked }))} /> Tank filled full
          </label>
          <div className="sm:col-span-2 lg:col-span-4 space-y-2">
            <ErrorLine message={save.error ? (save.error as Error).message : ''} />
            <button type="submit" className={btnPrimary} disabled={save.isPending}>Add fuel</button>
          </div>
        </form>
      )}

      {rates.length > 0 && (
        <p className="text-sm text-slate-800 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
          Latest consumption: <b>{rates[rates.length - 1].rate}</b> {rateLabel(asset.kind)} ({rates[rates.length - 1].litres} L over {rates[rates.length - 1].used} {unit}).
          A sudden change is worth a look.
        </p>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr><th className="text-left p-2">Date</th><th className="text-left p-2">Coupon</th><th className="text-right p-2">Litres</th><th className="text-right p-2">Amount</th>
              <th className="text-left p-2">Tank</th><th className="text-right p-2">Meter</th><th className="text-left p-2">Station</th>{role === 'admin' && <th className="p-2" />}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={8} className="p-4 text-center text-slate-600">No fuel recorded yet.</td></tr>}
            {rows.map(x => (
              <tr key={x.id} className={`border-t border-slate-100 ${x.voided ? 'line-through text-slate-400' : ''}`}>
                <td className="p-2 whitespace-nowrap">{fmtDay(x.date)}</td><td className="p-2">{x.couponNo}</td><td className="p-2 text-right">{x.litres}</td>
                <td className="p-2 text-right">{x.amount !== undefined ? fmtK(x.amount) : ''}</td><td className="p-2">{x.tankFull ? 'Full' : 'Used'}</td>
                <td className="p-2 text-right">{x.reading ?? ''}</td><td className="p-2">{x.station ?? ''}</td>
                {role === 'admin' && <td className="p-2">{x.voided ? <span className="text-xs text-slate-500">Void: {x.voidReason}</span> : <VoidControl line="fuel" id={x.id} assetId={asset.id} actor={actor} />}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
