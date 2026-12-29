// @/components/fleet/FleetWorkspace.tsx
//
// The school vehicle and genset log books. One workspace, two ways to use it:
//   officer (a teacher the admin made transport officer) fills the log
//   admin   (Head / Deputy) reads everything and can void a wrong line
// Used by /dashboard/admin/transport and /dashboard/teacher/transport.

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Car, Droplets, ScrollText, Wrench } from '@/components/icons';
import { listAssets, listFuel, listServices, listTrips } from '@/services/fleetService';
import { currentReading, rateLabel, serviceStatus, SERVICE_LABEL, totals } from '@/services/fleetPlan';
import { AssetsTab } from './AssetsTab';
import { FuelTab } from './FuelTab';
import { LogTab } from './LogTab';
import { ServiceTab } from './ServiceTab';
import { inputCls, type FleetRole } from './fleetUi';

type TabId = 'log' | 'fuel' | 'service' | 'assets';
const SERVICE_CLS = { ok: 'bg-emerald-100 text-emerald-800', soon: 'bg-amber-100 text-amber-800', overdue: 'bg-red-100 text-red-800', none: 'bg-slate-100 text-slate-700' } as const;

export function FleetWorkspace({ user, role }: { user: { uid: string; name: string }; role: FleetRole }) {
  const actor = { uid: user.uid, name: user.name };
  const [tab, setTab] = useState<TabId>('log');
  const [assetId, setAssetId] = useState('');
  const assetsQ = useQuery({ queryKey: ['fleet', 'assets'], queryFn: listAssets });
  const assets = assetsQ.data ?? [];
  const asset = assets.find(a => a.id === assetId);

  useEffect(() => {
    if (!assetId && assets.length) setAssetId((assets.find(a => a.active) ?? assets[0]).id);
  }, [assets, assetId]);

  const tripsQ = useQuery({ queryKey: ['fleet', assetId, 'trips'], queryFn: () => listTrips(assetId), enabled: !!assetId });
  const fuelQ = useQuery({ queryKey: ['fleet', assetId, 'fuel'], queryFn: () => listFuel(assetId), enabled: !!assetId });
  const svcQ = useQuery({ queryKey: ['fleet', assetId, 'services'], queryFn: () => listServices(assetId), enabled: !!assetId });
  const trips = tripsQ.data ?? [];
  const fuels = fuelQ.data ?? [];
  const services = svcQ.data ?? [];

  const reading = asset ? currentReading(asset, trips) : 0;
  const status = asset ? serviceStatus(asset, services, reading) : null;
  const sum = useMemo(() => totals(trips, fuels), [trips, fuels]);

  const tabs: { id: TabId; label: string; icon: typeof Car }[] = [
    { id: 'log', label: 'Log book', icon: ScrollText },
    { id: 'fuel', label: 'Fuel', icon: Droplets },
    { id: 'service', label: 'Service', icon: Wrench },
    { id: 'assets', label: 'Vehicles & gensets', icon: Car },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-gray-900 sm:text-[28px]">Transport log books</h1>
        <p className="text-sm text-slate-600 mt-1">
          {role === 'admin'
            ? 'Read the vehicle and genset log books. You can void a wrong line, with a reason.'
            : 'Fill in the log book for the school vehicle and the genset: journeys, fuel on coupons, and service.'}
        </p>
      </div>

      {assets.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Vehicle or genset" className={`${inputCls} w-auto min-w-[240px]`} value={assetId} onChange={e => setAssetId(e.target.value)}>
            {assets.map(a => <option key={a.id} value={a.id}>{a.name}{a.regNo ? ` — ${a.regNo}` : ''}</option>)}
          </select>
          {asset && (
            <>
              <span className="text-sm text-slate-700">Meter: <b>{reading}</b> {asset.meter}</span>
              {status && <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${SERVICE_CLS[status.state]}`}>
                {SERVICE_LABEL[status.state]}{status.dueAt !== undefined ? ` (at ${status.dueAt})` : ''}
              </span>}
              <span className="text-xs text-slate-600">
                {sum.journeys} {asset.kind === 'genset' ? 'runs' : 'journeys'} · {sum.distance} {asset.meter} · {sum.litres} L fuel ({rateLabel(asset.kind)} on the Fuel tab)
              </span>
            </>
          )}
        </div>
      )}

      <div role="tablist" className="flex gap-1 border-b border-slate-200">
        {tabs.map(t => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium flex items-center gap-1.5 border-b-2 -mb-px ${tab === t.id ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-600 hover:text-gray-900'}`}>
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {assetsQ.isError && <p role="alert" className="text-sm text-red-700">Could not load the log books. Check your connection and refresh.</p>}

      {tab === 'assets' && <AssetsTab assets={assets} role={role} actor={actor} />}
      {tab !== 'assets' && !asset && !assetsQ.isLoading && (
        <p className="text-sm text-slate-600">
          No vehicle or genset yet.{role === 'officer' ? ' Open "Vehicles & gensets" and add them first.' : ' The transport officer adds them.'}
        </p>
      )}
      {asset && tab === 'log' && <LogTab asset={asset} trips={trips} fuels={fuels} services={services} role={role} actor={actor} />}
      {asset && tab === 'fuel' && <FuelTab asset={asset} fuels={fuels} role={role} actor={actor} />}
      {asset && tab === 'service' && <ServiceTab asset={asset} services={services} role={role} actor={actor} />}
    </div>
  );
}
