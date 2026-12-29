// @/components/fleet/AssetsTab.tsx — the vehicles and gensets that have a log book.
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { saveAsset, setAssetActive, type Actor } from '@/services/fleetService';
import type { FleetAsset, FleetKind } from '@/types/fleet';
import { btnGhost, btnPrimary, ErrorLine, Field, inputCls, type FleetRole } from './fleetUi';

export function AssetsTab({ assets, role, actor }: { assets: FleetAsset[]; role: FleetRole; actor: Actor }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ kind: 'vehicle' as FleetKind, name: '', regNo: '', openingReading: '', serviceEvery: '' });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(p => ({ ...p, [k]: e.target.value }));
  const refresh = () => qc.invalidateQueries({ queryKey: ['fleet', 'assets'] });
  const add = useMutation({
    mutationFn: () => saveAsset(f, actor),
    onSuccess: () => { setF({ kind: 'vehicle', name: '', regNo: '', openingReading: '', serviceEvery: '' }); refresh(); },
  });
  const toggle = useMutation({ mutationFn: (a: FleetAsset) => setAssetActive(a.id, !a.active, actor), onSuccess: refresh });
  const genset = f.kind === 'genset';

  return (
    <div className="space-y-4">
      {role === 'officer' && (
        <form className="bg-white border border-slate-200 rounded-2xl p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={e => { e.preventDefault(); add.mutate(); }}>
          <Field label="Kind">
            <select className={inputCls} value={f.kind} onChange={set('kind')}><option value="vehicle">Vehicle</option><option value="genset">Genset</option></select>
          </Field>
          <Field label="Name and type" hint={genset ? 'For example "Genset 20 kVA"' : 'For example "Toyota Hilux, double cab"'}><input className={inputCls} value={f.name} onChange={set('name')} /></Field>
          {!genset && <Field label="GRZ number"><input className={inputCls} value={f.regNo} onChange={set('regNo')} /></Field>}
          <Field label={`Meter reading now (${genset ? 'hours' : 'km'})`} hint="The log starts from here"><input inputMode="decimal" className={inputCls} value={f.openingReading} onChange={set('openingReading')} /></Field>
          <Field label={`Service every (${genset ? 'hours' : 'km'})`} hint="Optional"><input inputMode="decimal" className={inputCls} value={f.serviceEvery} onChange={set('serviceEvery')} /></Field>
          <div className="sm:col-span-2 lg:col-span-3 space-y-2">
            <ErrorLine message={add.error ? (add.error as Error).message : ''} />
            <button type="submit" className={btnPrimary} disabled={add.isPending}>Add to log book</button>
          </div>
        </form>
      )}
      <ul className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {assets.length === 0 && <li className="p-4 text-sm text-slate-600">Nothing added yet.{role === 'admin' ? ' The transport officer adds the vehicle and the genset.' : ''}</li>}
        {assets.map(a => (
          <li key={a.id} className="p-3 flex flex-wrap items-center gap-3 text-sm">
            <span className="font-medium text-gray-900">{a.name}</span>
            <span className="text-slate-600">{a.kind === 'vehicle' ? `GRZ ${a.regNo ?? ''}` : 'Genset'} · {a.meter}</span>
            {!a.active && <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">Switched off</span>}
            {role === 'officer' && <button className={`${btnGhost} ml-auto`} onClick={() => toggle.mutate(a)}>{a.active ? 'Switch off' : 'Switch on'}</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
