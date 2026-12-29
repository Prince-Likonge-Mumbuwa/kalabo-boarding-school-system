// @/components/fleet/LogTab.tsx — the journey log, in the order of the paper log book.
import { Fragment, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Download, Printer } from '@/components/icons';
import { recordTrip, type Actor } from '@/services/fleetService';
import { buildLog, currentReading, sheetRows, todayIso } from '@/services/fleetPlan';
import { downloadLogBookCsv, printLogBook } from '@/services/fleetExport';
import type { FleetAsset, FleetFuel, FleetService, FleetTrip } from '@/types/fleet';
import { btnGhost, btnPrimary, ErrorLine, Field, fmtDay, inputCls, VoidControl, type FleetRole } from './fleetUi';

export function LogTab({ asset, trips, fuels, services, role, actor }: {
  asset: FleetAsset; trips: FleetTrip[]; fuels: FleetFuel[]; services: FleetService[]; role: FleetRole; actor: Actor;
}) {
  const qc = useQueryClient();
  const genset = asset.kind === 'genset';
  const unit = genset ? 'hours' : 'km';
  const last = currentReading(asset, trips);
  const log = useMemo(() => buildLog(asset, trips), [asset, trips]);
  const [f, setF] = useState({ date: todayIso(), purpose: '', from: '', to: '', driver: '', authorisedBy: '', start: '', finish: '' });
  const [note, setNote] = useState('');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(p => ({ ...p, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => recordTrip({ assetId: asset.id, ...f, start: f.start === '' ? last : f.start }, actor),
    onSuccess: () => {
      setF(p => ({ ...p, purpose: '', from: '', to: '', start: '', finish: '' }));
      qc.invalidateQueries({ queryKey: ['fleet', asset.id] });
    },
  });

  const sheet = () => sheetRows(log, fuels, services);

  return (
    <div className="space-y-4">
      {role === 'officer' && (
        <form
          className="bg-white border border-slate-200 rounded-2xl p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={e => { e.preventDefault(); save.mutate(); }}
        >
          <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={set('date')} /></Field>
          <Field label={genset ? 'Reason for running' : 'Purpose'}><input className={inputCls} value={f.purpose} onChange={set('purpose')} /></Field>
          {!genset && <Field label="From"><input className={inputCls} value={f.from} onChange={set('from')} /></Field>}
          {!genset && <Field label="To"><input className={inputCls} value={f.to} onChange={set('to')} /></Field>}
          <Field label={genset ? "Operator's name" : "Driver's name"}><input className={inputCls} value={f.driver} onChange={set('driver')} /></Field>
          <Field label="Authorising officer" hint="Head or Deputy who allowed it">
            <input className={inputCls} list="fleet-authorisers" value={f.authorisedBy} onChange={set('authorisedBy')} />
            <datalist id="fleet-authorisers"><option value="Head Teacher" /><option value="Deputy Head Teacher" /></datalist>
          </Field>
          <Field label={`Start (${unit})`} hint={`Last finish: ${last}`}><input inputMode="decimal" className={inputCls} placeholder={String(last)} value={f.start} onChange={set('start')} /></Field>
          <Field label={`Finish (${unit})`}><input inputMode="decimal" className={inputCls} value={f.finish} onChange={set('finish')} /></Field>
          <div className="sm:col-span-2 lg:col-span-4 space-y-2">
            <ErrorLine message={save.error ? (save.error as Error).message : ''} />
            <button type="submit" className={btnPrimary} disabled={save.isPending}>{genset ? 'Add run' : 'Add journey'}</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        <button className={btnGhost} disabled={!log.length} onClick={() => downloadLogBookCsv(asset, sheet())}><Download size={13} /> Excel (CSV)</button>
        <button
          className={btnGhost}
          disabled={!log.length}
          onClick={() => setNote(printLogBook(asset, sheet()) ? '' : 'Your browser blocked the print window. Allow pop-ups for this site and try again.')}
        >
          <Printer size={13} /> Print log book
        </button>
      </div>
      <ErrorLine message={note} />

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr>
              <th className="text-left p-2">Date</th><th className="text-left p-2">{genset ? 'Reason' : 'Purpose'}</th>
              {!genset && <th className="text-left p-2">From</th>}{!genset && <th className="text-left p-2">To</th>}
              <th className="text-left p-2">{genset ? 'Operator' : 'Driver'}</th><th className="text-left p-2">Authorised by</th>
              <th className="text-right p-2">Start</th><th className="text-right p-2">Finish</th><th className="text-right p-2">{genset ? 'Hours' : 'K/M'}</th>
              {role === 'admin' && <th className="p-2" />}
            </tr>
          </thead>
          <tbody>
            {log.length === 0 && <tr><td colSpan={10} className="p-4 text-center text-slate-600">No {genset ? 'runs' : 'journeys'} recorded yet.</td></tr>}
            {log.map(t => (
              <Fragment key={t.id}>
                {t.gap > 0 && (
                  <tr key={`${t.id}-gap`} className="bg-amber-50">
                    <td colSpan={10} className="px-2 py-1 text-xs text-amber-900">
                      <AlertTriangle size={12} className="inline mr-1" />
                      {t.gap} {unit} not recorded before this entry (last finish {t.start - t.gap}, this start {t.start}).
                    </td>
                  </tr>
                )}
                <tr key={t.id} className={`border-t border-slate-100 ${t.voided ? 'line-through text-slate-400' : ''}`}>
                  <td className="p-2 whitespace-nowrap">{fmtDay(t.date)}</td><td className="p-2">{t.purpose}</td>
                  {!genset && <td className="p-2">{t.from}</td>}{!genset && <td className="p-2">{t.to}</td>}
                  <td className="p-2">{t.driver}</td><td className="p-2">{t.authorisedBy}</td>
                  <td className="p-2 text-right">{t.start}</td><td className="p-2 text-right">{t.finish}</td><td className="p-2 text-right font-medium">{t.distance}</td>
                  {role === 'admin' && (
                    <td className="p-2 no-underline">
                      {t.voided ? <span className="text-xs text-slate-500 no-underline">Void: {t.voidReason}</span> : <VoidControl line="trip" id={t.id} assetId={asset.id} actor={actor} />}
                    </td>
                  )}
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
