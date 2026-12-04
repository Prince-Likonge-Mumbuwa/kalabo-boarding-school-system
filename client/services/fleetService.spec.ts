// The log-book service against an in-memory Firestore.
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => await import('../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {} }));

import { getDocData, resetStore, store } from '../test/fakeFirestore';
import {
  assignTransportOfficer, endTransportOfficer, isTransportOfficer, listAssets, listFuel, listServices, listTransportOfficers,
  listTrips, recordFuel, recordService, recordTrip, saveAsset, setAssetActive, voidLine,
} from './fleetService';
import { buildLog, currentReading } from './fleetPlan';

const officer = { uid: 'TO', name: 'Mr Transport' };
const head = { uid: 'HEAD', name: 'Head Teacher' };
const rows = (col: string) => [...(store.get(col)?.entries() ?? [])].map(([id, d]) => ({ id, ...(d as any) }));

async function newVehicle() {
  return saveAsset({ kind: 'vehicle', name: 'Toyota Hilux, double cab', regNo: 'grz 123 ab', openingReading: 1000, serviceEvery: 5000 }, officer);
}
const trip = (assetId: string, o: any = {}) => ({
  assetId, date: '2026-03-02', purpose: 'Collect food', from: 'School', to: 'Mongu', driver: 'Mr Driver', authorisedBy: 'Head Teacher', start: 1000, finish: 1060, ...o,
});

beforeEach(() => resetStore({}));

describe('role', () => {
  it('assign, check and end the transport officer', async () => {
    expect(await isTransportOfficer('T9')).toBe(false);
    await assignTransportOfficer({ id: 'T9', name: 'Mr Nine' }, head);
    expect(await isTransportOfficer('T9')).toBe(true);
    expect((await listTransportOfficers())[0]).toMatchObject({ teacherId: 'T9', status: 'active' });
    await endTransportOfficer('T9', head);
    expect(await isTransportOfficer('T9')).toBe(false);
    expect(await isTransportOfficer(undefined)).toBe(false);
  });
});

describe('assets', () => {
  it('saves a vehicle (km, GRZ upper-case) and a genset (hours)', async () => {
    const v = await newVehicle();
    const g = await saveAsset({ kind: 'genset', name: 'Genset 20kVA', openingReading: 50 }, officer);
    expect(getDocData('fleet_assets', v)).toMatchObject({ meter: 'km', regNo: 'GRZ 123 AB', openingReading: 1000, active: true });
    expect(getDocData('fleet_assets', g)).toMatchObject({ meter: 'hours', regNo: null });
    expect((await listAssets()).length).toBe(2);
  });
  it('refuses a vehicle with no GRZ number', async () => {
    await expect(saveAsset({ kind: 'vehicle', name: 'Hilux', openingReading: 0 }, officer)).rejects.toThrow(/GRZ/);
  });
});

describe('journeys', () => {
  it('records a journey with the distance worked out, then the next must continue from it', async () => {
    const id = await newVehicle();
    const t = await recordTrip(trip(id), officer);
    expect(getDocData('fleet_trips', t)).toMatchObject({ distance: 60, recordedBy: 'TO', start: 1000, finish: 1060 });
    await expect(recordTrip(trip(id, { start: 1050, finish: 1080 }), officer)).rejects.toThrow(/cannot go back/);
    await expect(recordTrip(trip(id, { start: 1060, finish: 1090 }), officer)).resolves.toBeTruthy();
    expect(currentReading({ openingReading: 1000 }, await listTrips(id))).toBe(1090);
  });
  it('shows a gap when kilometres were not recorded', async () => {
    const id = await newVehicle();
    await recordTrip(trip(id), officer);
    await recordTrip(trip(id, { start: 1100, finish: 1120 }), officer);
    expect(buildLog({ openingReading: 1000 }, await listTrips(id)).map(r => r.gap)).toEqual([0, 40]);
  });
  it('a genset run needs no From/To', async () => {
    const g = await saveAsset({ kind: 'genset', name: 'Genset 20kVA', openingReading: 50 }, officer);
    await expect(recordTrip({ assetId: g, date: '2026-03-02', purpose: 'Power cut', driver: 'Mr Op', authorisedBy: 'Deputy', start: 50, finish: 53.5 }, officer)).resolves.toBeTruthy();
  });
  it('refuses entries for a switched-off vehicle', async () => {
    const id = await newVehicle();
    await setAssetActive(id, false, officer);
    await expect(recordTrip(trip(id), officer)).rejects.toThrow(/switched off/);
  });
});

describe('fuel and service', () => {
  it('records fuel on a coupon, once', async () => {
    const id = await newVehicle();
    const base = { assetId: id, date: '2026-03-02', couponNo: 'C-100', litres: '40', amount: '1200', tankFull: true, reading: '1060' };
    await recordFuel(base, officer);
    expect(rows('fleet_fuel')[0]).toMatchObject({ couponNo: 'C-100', litres: 40, amount: 1200, tankFull: true, reading: 1060 });
    await expect(recordFuel({ ...base, litres: 10 }, officer)).rejects.toThrow(/already recorded/);
    expect(await listFuel(id)).toHaveLength(1);
  });
  it('records a service', async () => {
    const id = await newVehicle();
    await recordService({ assetId: id, date: '2026-03-03', type: 'Oil change', detail: '5 L 15W-40', reading: 1060 }, officer);
    expect((await listServices(id))[0]).toMatchObject({ type: 'Oil change', reading: 1060 });
    await expect(recordService({ assetId: id, date: '2026-03-03', type: '' }, officer)).rejects.toThrow(/what was done/);
  });
});

describe('voiding', () => {
  it('crosses out a wrong journey, which frees its meter range', async () => {
    const id = await newVehicle();
    const t = await recordTrip(trip(id), officer);
    await expect(voidLine('trip', t, 'no', head)).rejects.toThrow(/Say why/);
    await voidLine('trip', t, 'Wrong reading typed', head);
    expect(getDocData('fleet_trips', t)).toMatchObject({ voided: true, voidReason: 'Wrong reading typed', voidedBy: 'HEAD' });
    await expect(voidLine('trip', t, 'Wrong reading typed', head)).rejects.toThrow(/already/);
    await expect(recordTrip(trip(id), officer)).resolves.toBeTruthy();
  });
  it('a voided coupon can be entered again', async () => {
    const id = await newVehicle();
    const f = await recordFuel({ assetId: id, date: '2026-03-02', couponNo: 'C-9', litres: 20, tankFull: false }, officer);
    await voidLine('fuel', f, 'Entered for the wrong vehicle', head);
    await expect(recordFuel({ assetId: id, date: '2026-03-02', couponNo: 'C-9', litres: 20, tankFull: false }, officer)).resolves.toBeTruthy();
  });
});
