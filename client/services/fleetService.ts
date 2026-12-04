// @/services/fleetService.ts
//
// Vehicle and genset log books on Firestore. The rules of the log live in
// fleetPlan.ts; this file reads and writes.
//
//   staff_roles/{teacherId}__transport-officer   who fills the log (admin sets)
//   fleet_assets/{id}      a vehicle or a genset
//   fleet_trips/{id}       a journey or a run
//   fleet_fuel/{id}        fuel received on a coupon
//   fleet_services/{id}    a service
//
// Lines are written once. A mistake is voided by an admin (Head / Deputy)
// with a reason; the line stays on the sheet, crossed out.

import {
  collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, type DocumentData,
} from '@/lib/auditedFirestore';
import { db } from '@/lib/firebase';
import {
  FLEET_ASSETS, FLEET_FUEL, FLEET_SERVICES, FLEET_TRIPS, TRANSPORT_OFFICER_ROLE,
  type FleetAsset, type FleetFuel, type FleetKind, type FleetService, type FleetTrip,
} from '@/types/fleet';
import {
  hasCoupon, meterUnitFor, parseNum, round1, round2, validateAsset, validateFuel, validateService, validateTrip,
} from './fleetPlan';

const STAFF_ROLES = 'staff_roles';
export type Actor = { uid: string; name: string };

const toDate = (v: any): Date | undefined =>
  !v ? undefined : v instanceof Date ? v : typeof v.toDate === 'function' ? v.toDate() : typeof v === 'string' ? new Date(v) : v.seconds ? new Date(v.seconds * 1000) : undefined;
const clean = <T extends Record<string, any>>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
const fail = (errors: string[]): never => { throw new Error(errors[0] || 'Could not save.'); };
const str = (v: unknown) => String(v ?? '').trim();

// ==================== THE ROLE ====================

export interface TransportRole {
  id: string; teacherId: string; teacherName: string; teacherEmail?: string;
  status: 'active' | 'ended'; startDate?: Date; endDate?: Date | null;
}

export const transportRoleDocId = (teacherId: string) => `${teacherId}__${TRANSPORT_OFFICER_ROLE}`;

export async function listTransportOfficers(): Promise<TransportRole[]> {
  const snap = await getDocs(query(collection(db, STAFF_ROLES), where('role', '==', TRANSPORT_OFFICER_ROLE)));
  return snap.docs
    .map(d => {
      const x = d.data();
      return {
        id: d.id, teacherId: x.teacherId, teacherName: x.teacherName || '', teacherEmail: x.teacherEmail ?? undefined,
        status: x.status === 'active' ? 'active' : 'ended', startDate: toDate(x.startDate), endDate: toDate(x.endDate) ?? null,
      } as TransportRole;
    })
    .sort((a, b) => (a.status === b.status ? a.teacherName.localeCompare(b.teacherName) : a.status === 'active' ? -1 : 1));
}

export async function isTransportOfficer(teacherId: string | undefined | null): Promise<boolean> {
  if (!teacherId) return false;
  try {
    const snap = await getDoc(doc(db, STAFF_ROLES, transportRoleDocId(teacherId)));
    return snap.exists() && snap.data()?.status === 'active';
  } catch {
    return false;
  }
}

export async function assignTransportOfficer(teacher: { id: string; name: string; email?: string }, by: Actor): Promise<void> {
  const ref = doc(db, STAFF_ROLES, transportRoleDocId(teacher.id));
  const snap = await getDoc(ref);
  const history = (snap.exists() ? snap.data()?.history : null) ?? [];
  await setDoc(ref, {
    teacherId: teacher.id, teacherName: teacher.name, teacherEmail: teacher.email ?? null,
    role: TRANSPORT_OFFICER_ROLE, status: 'active', startDate: new Date(), endDate: null,
    assignedBy: by.uid, assignedByName: by.name,
    history: [...history, { action: 'assigned', at: new Date().toISOString(), byName: by.name }],
    updatedAt: serverTimestamp(),
  });
}

export async function endTransportOfficer(teacherId: string, by: Actor): Promise<void> {
  const ref = doc(db, STAFF_ROLES, transportRoleDocId(teacherId));
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const history = snap.data()?.history ?? [];
  await updateDoc(ref, {
    status: 'ended', endDate: new Date(),
    history: [...history, { action: 'ended', at: new Date().toISOString(), byName: by.name }],
    updatedAt: serverTimestamp(),
  });
}

// ==================== ASSETS ====================

export function mapAsset(id: string, d: DocumentData): FleetAsset {
  return {
    id, kind: d.kind === 'genset' ? 'genset' : 'vehicle', name: d.name || '', regNo: d.regNo || undefined,
    meter: d.meter === 'hours' ? 'hours' : 'km', openingReading: Number(d.openingReading) || 0,
    serviceEvery: d.serviceEvery ? Number(d.serviceEvery) : undefined, active: d.active !== false, createdAt: toDate(d.createdAt),
  };
}

export async function listAssets(): Promise<FleetAsset[]> {
  const snap = await getDocs(collection(db, FLEET_ASSETS));
  return snap.docs.map(d => mapAsset(d.id, d.data())).sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name));
}

export interface AssetInput { kind: FleetKind; name: string; regNo?: string; openingReading: unknown; serviceEvery?: unknown }

export async function saveAsset(input: AssetInput, by: Actor, id?: string): Promise<string> {
  const openingReading = parseNum(input.openingReading);
  const serviceEvery = str(input.serviceEvery) === '' ? undefined : parseNum(input.serviceEvery);
  const v = validateAsset({ kind: input.kind, name: input.name, regNo: input.regNo, openingReading, serviceEvery });
  if (v.length) fail(v);
  const fields = clean({
    kind: input.kind, name: str(input.name), regNo: input.kind === 'vehicle' ? str(input.regNo).toUpperCase() : null,
    meter: meterUnitFor(input.kind), serviceEvery: serviceEvery ?? null,
  });
  if (id) {
    // The opening reading is history; it is not edited after the first entry.
    await updateDoc(doc(db, FLEET_ASSETS, id), { ...fields, updatedAt: serverTimestamp(), updatedBy: by.uid });
    return id;
  }
  const ref = doc(collection(db, FLEET_ASSETS));
  await setDoc(ref, { ...fields, openingReading, active: true, createdAt: serverTimestamp(), createdBy: by.uid, createdByName: by.name });
  return ref.id;
}

export async function setAssetActive(id: string, active: boolean, by: Actor): Promise<void> {
  await updateDoc(doc(db, FLEET_ASSETS, id), { active, updatedAt: serverTimestamp(), updatedBy: by.uid });
}

async function getAsset(id: string): Promise<FleetAsset> {
  const snap = await getDoc(doc(db, FLEET_ASSETS, id));
  if (!snap.exists()) throw new Error('That vehicle or genset no longer exists.');
  const a = mapAsset(snap.id, snap.data());
  if (!a.active) throw new Error(`${a.name} is switched off. Switch it on to add entries.`);
  return a;
}

// ==================== TRIPS ====================

const mapTrip = (id: string, d: DocumentData): FleetTrip => ({
  id, assetId: d.assetId, date: d.date, purpose: d.purpose || '', from: d.from || '', to: d.to || '', driver: d.driver || '',
  authorisedBy: d.authorisedBy || '', start: Number(d.start) || 0, finish: Number(d.finish) || 0, distance: Number(d.distance) || 0,
  recordedBy: d.recordedBy, recordedByName: d.recordedByName || '', createdAt: toDate(d.createdAt),
  voided: d.voided === true, voidReason: d.voidReason || undefined, voidedByName: d.voidedByName || undefined,
});

export async function listTrips(assetId: string): Promise<FleetTrip[]> {
  const snap = await getDocs(query(collection(db, FLEET_TRIPS), where('assetId', '==', assetId)));
  return snap.docs.map(d => mapTrip(d.id, d.data()));
}

export interface TripInput { assetId: string; date: string; purpose: string; from?: string; to?: string; driver: string; authorisedBy: string; start: unknown; finish: unknown }

export async function recordTrip(input: TripInput, by: Actor): Promise<string> {
  const asset = await getAsset(input.assetId);
  const existing = await listTrips(asset.id);
  const v = validateTrip(input, asset, existing);
  if (v.length) fail(v);
  const start = parseNum(input.start);
  const finish = parseNum(input.finish);
  const ref = doc(collection(db, FLEET_TRIPS));
  await setDoc(ref, {
    assetId: asset.id, date: input.date, purpose: str(input.purpose), from: str(input.from), to: str(input.to),
    driver: str(input.driver), authorisedBy: str(input.authorisedBy), start, finish, distance: round1(finish - start),
    recordedBy: by.uid, recordedByName: by.name, createdAt: serverTimestamp(),
  });
  return ref.id;
}

// ==================== FUEL ====================

const mapFuel = (id: string, d: DocumentData): FleetFuel => ({
  id, assetId: d.assetId, date: d.date, couponNo: d.couponNo || '', litres: Number(d.litres) || 0,
  amount: d.amount === null || d.amount === undefined ? undefined : Number(d.amount), station: d.station || undefined,
  tankFull: d.tankFull === true, reading: d.reading === null || d.reading === undefined ? undefined : Number(d.reading),
  recordedBy: d.recordedBy, recordedByName: d.recordedByName || '', createdAt: toDate(d.createdAt),
  voided: d.voided === true, voidReason: d.voidReason || undefined, voidedByName: d.voidedByName || undefined,
});

export async function listFuel(assetId: string): Promise<FleetFuel[]> {
  const snap = await getDocs(query(collection(db, FLEET_FUEL), where('assetId', '==', assetId)));
  return snap.docs.map(d => mapFuel(d.id, d.data()));
}

export interface FuelInput { assetId: string; date: string; couponNo: string; litres: unknown; amount?: unknown; station?: string; tankFull: boolean; reading?: unknown }

export async function recordFuel(input: FuelInput, by: Actor): Promise<string> {
  const asset = await getAsset(input.assetId);
  const v = validateFuel(input);
  if (v.length) fail(v);
  // A coupon is used once, for any vehicle or genset.
  const all = await getDocs(query(collection(db, FLEET_FUEL), where('couponNo', '==', str(input.couponNo))));
  if (hasCoupon(all.docs.map(d => mapFuel(d.id, d.data())), input.couponNo)) fail([`Coupon ${str(input.couponNo)} is already recorded.`]);
  const ref = doc(collection(db, FLEET_FUEL));
  await setDoc(ref, clean({
    assetId: asset.id, date: input.date, couponNo: str(input.couponNo), litres: round2(parseNum(input.litres)),
    amount: str(input.amount) === '' ? undefined : round2(parseNum(input.amount)), station: str(input.station) || undefined,
    tankFull: input.tankFull === true, reading: str(input.reading) === '' ? undefined : parseNum(input.reading),
    recordedBy: by.uid, recordedByName: by.name, createdAt: serverTimestamp(),
  }));
  return ref.id;
}

// ==================== SERVICE ====================

const mapService = (id: string, d: DocumentData): FleetService => ({
  id, assetId: d.assetId, date: d.date, type: d.type || '', detail: d.detail || undefined,
  reading: d.reading === null || d.reading === undefined ? undefined : Number(d.reading),
  recordedBy: d.recordedBy, recordedByName: d.recordedByName || '', createdAt: toDate(d.createdAt),
  voided: d.voided === true, voidReason: d.voidReason || undefined, voidedByName: d.voidedByName || undefined,
});

export async function listServices(assetId: string): Promise<FleetService[]> {
  const snap = await getDocs(query(collection(db, FLEET_SERVICES), where('assetId', '==', assetId)));
  return snap.docs.map(d => mapService(d.id, d.data()));
}

export interface ServiceInput { assetId: string; date: string; type: string; detail?: string; reading?: unknown }

export async function recordService(input: ServiceInput, by: Actor): Promise<string> {
  const asset = await getAsset(input.assetId);
  const v = validateService(input);
  if (v.length) fail(v);
  const ref = doc(collection(db, FLEET_SERVICES));
  await setDoc(ref, clean({
    assetId: asset.id, date: input.date, type: str(input.type), detail: str(input.detail) || undefined,
    reading: str(input.reading) === '' ? undefined : parseNum(input.reading),
    recordedBy: by.uid, recordedByName: by.name, createdAt: serverTimestamp(),
  }));
  return ref.id;
}

// ==================== VOID (Head / Deputy) ====================

export type FleetLine = 'trip' | 'fuel' | 'service';
const LINE_COLLECTION: Record<FleetLine, string> = { trip: FLEET_TRIPS, fuel: FLEET_FUEL, service: FLEET_SERVICES };

/** Cross out a wrong line. It stays on the sheet and drops out of every total. */
export async function voidLine(line: FleetLine, id: string, reason: string, by: Actor): Promise<void> {
  if (str(reason).length < 5) fail(['Say why this line is wrong (at least a few words).']);
  const ref = doc(db, LINE_COLLECTION[line], id);
  const snap = await getDoc(ref);
  if (!snap.exists()) fail(['That line no longer exists.']);
  if (snap.data()?.voided === true) fail(['That line is already voided.']);
  await updateDoc(ref, { voided: true, voidReason: str(reason), voidedBy: by.uid, voidedByName: by.name, voidedAt: serverTimestamp() });
}
