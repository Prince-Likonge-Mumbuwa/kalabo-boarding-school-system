// @/services/fleetPlan.ts
//
// The rules of the log book, with no database in sight (so they are easy to test).

import type { FleetAsset, FleetFuel, FleetService, FleetTrip } from '@/types/fleet';

export const round1 = (n: number) => Math.round((Number(n) + Number.EPSILON) * 10) / 10;
export const round2 = (n: number) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export const isIsoDate = (s: unknown): s is string => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};
export const todayIso = (now = new Date()) => now.toISOString().slice(0, 10);
/** Parse a typed number: "12 500,5" and "12500.5" both work. */
export const parseNum = (v: unknown): number => {
  if (typeof v === 'number') return v;
  const n = Number(String(v ?? '').replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};

const text = (s: unknown) => String(s ?? '').trim();
const live = <T extends { voided?: boolean }>(rows: T[]) => rows.filter(r => !r.voided);

// ---------- assets ----------

export function validateAsset(a: Partial<FleetAsset>): string[] {
  const e: string[] = [];
  if (text(a.name).length < 3) e.push('Give the name and type, for example "Toyota Hilux, double cab".');
  if (a.kind !== 'vehicle' && a.kind !== 'genset') e.push('Choose vehicle or genset.');
  if (a.kind === 'vehicle' && text(a.regNo).length < 3) e.push('A vehicle needs its GRZ number.');
  if (!Number.isFinite(a.openingReading) || (a.openingReading as number) < 0) e.push('Enter the meter reading as it is now.');
  if (a.serviceEvery !== undefined && (!Number.isFinite(a.serviceEvery) || a.serviceEvery <= 0)) e.push('Service interval must be more than zero.');
  return e;
}

export const meterUnitFor = (kind: FleetAsset['kind']) => (kind === 'genset' ? 'hours' : 'km');

// ---------- trips ----------

const byMeter = (a: FleetTrip, b: FleetTrip) => a.start - b.start || a.finish - b.finish || a.date.localeCompare(b.date);

/** The meter reading after the last good journey (or the opening reading). */
export function currentReading(asset: Pick<FleetAsset, 'openingReading'>, trips: FleetTrip[]): number {
  const ok = live(trips);
  return ok.length ? Math.max(asset.openingReading, ...ok.map(t => t.finish)) : asset.openingReading;
}

export function validateTrip(
  t: { date: unknown; purpose: unknown; from?: unknown; to?: unknown; driver: unknown; authorisedBy: unknown; start: unknown; finish: unknown },
  asset: Pick<FleetAsset, 'kind' | 'openingReading'>,
  trips: FleetTrip[],
  today = todayIso(),
): string[] {
  const e: string[] = [];
  if (!isIsoDate(t.date)) e.push('Enter the date.');
  else if (t.date > today) e.push('The date is in the future.');
  if (text(t.purpose).length < 3) e.push(asset.kind === 'genset' ? 'Say why the genset ran.' : 'Say the purpose of the journey.');
  if (asset.kind === 'vehicle') {
    if (!text(t.from)) e.push('Enter where the journey started (From).');
    if (!text(t.to)) e.push('Enter where it went (To).');
  }
  if (text(t.driver).length < 2) e.push(asset.kind === 'genset' ? "Enter the operator's name." : "Enter the driver's name.");
  if (text(t.authorisedBy).length < 2) e.push('Enter the authorising officer.');
  const start = parseNum(t.start);
  const finish = parseNum(t.finish);
  if (!Number.isFinite(start) || start < 0) e.push('Enter the start reading.');
  else if (!Number.isFinite(finish)) e.push('Enter the finish reading.');
  else if (finish <= start) e.push('The finish reading must be more than the start.');
  else {
    const last = currentReading(asset, trips);
    if (start < last) e.push(`The start reading (${start}) is below the last finish (${last}). The meter cannot go back.`);
  }
  return e;
}

/** Distance between the last finish and this start: an unrecorded stretch. */
export function gapBefore(asset: Pick<FleetAsset, 'openingReading'>, trips: FleetTrip[], start: number): number {
  return round1(Math.max(0, start - currentReading(asset, trips)));
}

export type LogRow = FleetTrip & { gap: number };

/** The log in order, each journey marked with any unrecorded gap before it. */
export function buildLog(asset: Pick<FleetAsset, 'openingReading'>, trips: FleetTrip[]): LogRow[] {
  const rows = [...trips].sort(byMeter);
  let last = asset.openingReading;
  return rows.map(t => {
    const gap = t.voided ? 0 : round1(Math.max(0, t.start - last));
    if (!t.voided) last = Math.max(last, t.finish);
    return { ...t, gap };
  });
}

// ---------- fuel ----------

export function validateFuel(f: { date: unknown; couponNo: unknown; litres: unknown; amount?: unknown; reading?: unknown }, today = todayIso()): string[] {
  const e: string[] = [];
  if (!isIsoDate(f.date)) e.push('Enter the date.');
  else if (f.date > today) e.push('The date is in the future.');
  if (text(f.couponNo).length < 1) e.push('Enter the coupon number.');
  const l = parseNum(f.litres);
  if (!Number.isFinite(l) || l <= 0) e.push('Enter the litres received.');
  if (text(f.amount) !== '' && !(parseNum(f.amount) >= 0)) e.push('The amount must be a number.');
  if (text(f.reading) !== '' && !(parseNum(f.reading) >= 0)) e.push('The meter reading must be a number.');
  return e;
}

export function hasCoupon(fuels: FleetFuel[], couponNo: string): boolean {
  const k = text(couponNo).toLowerCase();
  return live(fuels).some(f => text(f.couponNo).toLowerCase() === k);
}

export interface Consumption { date: string; litres: number; used: number; rate: number }

/**
 * Tank-to-tank consumption. Between two "tank full" fills that both have a
 * meter reading, the fuel put in (including the later fill) was burned over
 * the distance between the readings.
 * vehicle → km per litre, genset → litres per hour.
 */
export function consumption(asset: Pick<FleetAsset, 'kind'>, fuels: FleetFuel[]): Consumption[] {
  const rows = live(fuels).filter(f => f.reading !== undefined).sort((a, b) => (a.reading as number) - (b.reading as number));
  const out: Consumption[] = [];
  let prev: FleetFuel | null = null;
  let litres = 0;
  for (const f of rows) {
    if (prev) litres += f.litres;
    if (f.tankFull) {
      if (prev) {
        const used = round1((f.reading as number) - (prev.reading as number));
        if (used > 0 && litres > 0) {
          out.push({ date: f.date, litres: round2(litres), used, rate: asset.kind === 'genset' ? round2(litres / used) : round2(used / litres) });
        }
      }
      prev = f;
      litres = 0;
    }
  }
  return out;
}

export const rateLabel = (kind: FleetAsset['kind']) => (kind === 'genset' ? 'litres per hour' : 'km per litre');

// ---------- service ----------

export function validateService(s: { date: unknown; type: unknown; reading?: unknown }, today = todayIso()): string[] {
  const e: string[] = [];
  if (!isIsoDate(s.date)) e.push('Enter the date.');
  else if (s.date > today) e.push('The date is in the future.');
  if (text(s.type).length < 3) e.push('Say what was done (oil, filter, greasing...).');
  if (text(s.reading) !== '' && !(parseNum(s.reading) >= 0)) e.push('The meter reading must be a number.');
  return e;
}

export type ServiceState = 'ok' | 'soon' | 'overdue' | 'none';
export interface ServiceStatus { state: ServiceState; dueAt?: number; remaining?: number; lastAt: number }

/** When the next service is due, counted from the last one that has a reading. */
export function serviceStatus(asset: Pick<FleetAsset, 'serviceEvery' | 'openingReading'>, services: FleetService[], reading: number): ServiceStatus {
  const lastAt = Math.max(asset.openingReading, ...live(services).map(s => s.reading ?? 0));
  if (!asset.serviceEvery) return { state: 'none', lastAt };
  const dueAt = round1(lastAt + asset.serviceEvery);
  const remaining = round1(dueAt - reading);
  const state: ServiceState = remaining < 0 ? 'overdue' : remaining <= asset.serviceEvery * 0.1 ? 'soon' : 'ok';
  return { state, dueAt, remaining, lastAt };
}

export const SERVICE_LABEL: Record<ServiceState, string> = {
  ok: 'Service not due', soon: 'Service due soon', overdue: 'Service overdue', none: 'No service interval set',
};

// ---------- totals ----------

export function totals(trips: FleetTrip[], fuels: FleetFuel[], from?: string, to?: string) {
  const inRange = (d: string) => (!from || d >= from) && (!to || d <= to);
  const t = live(trips).filter(x => inRange(x.date));
  const f = live(fuels).filter(x => inRange(x.date));
  return {
    journeys: t.length,
    distance: round1(t.reduce((s, x) => s + x.distance, 0)),
    litres: round2(f.reduce((s, x) => s + x.litres, 0)),
    spent: round2(f.reduce((s, x) => s + (x.amount ?? 0), 0)),
  };
}

// ---------- the paper sheet ----------

export interface SheetRow {
  date: string; purpose: string; from: string; to: string; driver: string; authorisedBy: string;
  start: number | null; finish: number | null; km: number | null; fuel: string; service: string;
  voided: boolean; gap: number;
}

const fuelText = (f: FleetFuel) => `${f.litres} L ${f.tankFull ? '(tank full)' : '(used)'} · coupon ${f.couponNo}`;
const serviceText = (s: FleetService) => [s.type, s.detail].filter(Boolean).join(' – ');

/**
 * The log as the paper sheet shows it: one row per journey, with the fuel and
 * the service of that day beside it. Fuel or service on a day with no journey
 * gets a row of its own.
 */
export function sheetRows(log: LogRow[], fuels: FleetFuel[], services: FleetService[]): SheetRow[] {
  const fuelLeft = live(fuels).sort((a, b) => a.date.localeCompare(b.date));
  const svcLeft = live(services).sort((a, b) => a.date.localeCompare(b.date));
  const rows: SheetRow[] = log.map(t => {
    const fi = t.voided ? -1 : fuelLeft.findIndex(f => f.date === t.date);
    const si = t.voided ? -1 : svcLeft.findIndex(s => s.date === t.date);
    const fuel = fi >= 0 ? fuelText(fuelLeft.splice(fi, 1)[0]) : '';
    const service = si >= 0 ? serviceText(svcLeft.splice(si, 1)[0]) : '';
    return {
      date: t.date, purpose: t.voided ? `VOID – ${t.voidReason ?? ''}`.trim() : t.purpose, from: t.from, to: t.to, driver: t.driver,
      authorisedBy: t.authorisedBy, start: t.start, finish: t.finish, km: t.voided ? null : t.distance, fuel, service, voided: !!t.voided, gap: t.gap,
    };
  });
  const blank = { purpose: '', from: '', to: '', driver: '', authorisedBy: '', start: null, finish: null, km: null, voided: false, gap: 0 };
  for (const f of fuelLeft) rows.push({ ...blank, date: f.date, fuel: fuelText(f), service: '' });
  for (const s of svcLeft) rows.push({ ...blank, date: s.date, fuel: '', service: serviceText(s) });
  return rows
    .map((r, i) => ({ r, i }))
    .sort((a, b) => a.r.date.localeCompare(b.r.date) || a.i - b.i)
    .map(x => x.r);
}
