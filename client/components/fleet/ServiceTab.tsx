// @/components/fleet/ServiceTab.tsx — oil, filters, greasing: the "service record" column of the paper log.
import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { recordService, type Actor } from '@/services/fleetService';
import { todayIso } from '@/services/fleetPlan';
import { SERVICE_TYPES, type FleetAsset, type FleetService } from '@/types/fleet';
import { btnPrimary, ErrorLine, Field, fmtDay, inputCls, VoidControl, type FleetRole } from './fleetUi';

export function ServiceTab({ asset, services, role, actor }: { asset: FleetAsset; services: FleetService[]; role: FleetRole; actor: Actor }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ date: todayIso(), type: SERVICE_TYPES[0] as string, detail: '', reading: '' });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(p => ({ ...p, [k]: e.target.value }));
  const rows = useMemo(() => [...services].sort((a, b) => b.date.localeCompare(a.date)), [services]);
  const save = useMutation({
    mutationFn: () => recordService({ assetId: asset.id, ...f }, actor),
    onSuccess: () => { setF(p => ({ ...p, detail: '', reading: '' })); qc.invalidateQueries({ queryKey: ['fleet', asset.id] }); },
  });

  return (
    <div className="space-y-4">
      {role === 'officer' && (
        <form className="bg-white border border-slate-200 rounded-2xl p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
          <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={set('date')} /></Field>
          <Field label="What was done">
            <select className={inputCls} value={f.type} onChange={set('type')}>{SERVICE_TYPES.map(t => <option key={t}>{t}</option>)}</select>
          </Field>
          <Field label="Details" hint="Oil used, who did it"><input className={inputCls} value={f.detail} onChange={set('detail')} /></Field>
          <Field label={`Meter now (${asset.meter})`} hint="Optional; the next service is counted from it"><input inputMode="decimal" className={inputCls} value={f.reading} onChange={set('reading')} /></Field>
          <div className="sm:col-span-2 lg:col-span-4 space-y-2">
            <ErrorLine message={save.error ? (save.error as Error).message : ''} />
            <button type="submit" className={btnPrimary} disabled={save.isPending}>Add service</button>
          </div>
        </form>
      )}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr><th className="text-left p-2">Date</th><th className="text-left p-2">Done</th><th className="text-left p-2">Details</th><th className="text-right p-2">Meter</th>{role === 'admin' && <th className="p-2" />}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-slate-600">No service recorded yet.</td></tr>}
            {rows.map(s => (
              <tr key={s.id} className={`border-t border-slate-100 ${s.voided ? 'line-through text-slate-400' : ''}`}>
                <td className="p-2 whitespace-nowrap">{fmtDay(s.date)}</td><td className="p-2">{s.type}</td><td className="p-2">{s.detail ?? ''}</td><td className="p-2 text-right">{s.reading ?? ''}</td>
                {role === 'admin' && <td className="p-2">{s.voided ? <span className="text-xs text-slate-500">Void: {s.voidReason}</span> : <VoidControl line="service" id={s.id} assetId={asset.id} actor={actor} />}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
