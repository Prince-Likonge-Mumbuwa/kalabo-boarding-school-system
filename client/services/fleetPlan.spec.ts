import { describe, expect, it } from 'vitest';
import type { FleetFuel, FleetService, FleetTrip } from '@/types/fleet';
import {
  buildLog, sheetRows, consumption, currentReading, gapBefore, hasCoupon, parseNum, serviceStatus, totals,
  validateAsset, validateFuel, validateService, validateTrip,
} from './fleetPlan';

const veh = { kind: 'vehicle' as const, openingReading: 1000 };
const gen = { kind: 'genset' as const, openingReading: 50 };
const trip = (o: Partial<FleetTrip>): FleetTrip => ({
  id: 'x', assetId: 'A', date: '2026-03-01', purpose: 'Trip', from: 'School', to: 'Town', driver: 'Mr D', authorisedBy: 'Head',
  start: 1000, finish: 1010, distance: 10, recordedBy: 'u', recordedByName: 'u', ...o,
});
const fuel = (o: Partial<FleetFuel>): FleetFuel => ({ id: 'f', assetId: 'A', date: '2026-03-01', couponNo: 'C1', litres: 10, tankFull: true, recordedBy: 'u', recordedByName: 'u', ...o });
const good = { date: '2026-03-02', purpose: 'Collect food', from: 'School', to: 'Mongu', driver: 'Mr Driver', authorisedBy: 'Head', start: 1000, finish: 1060 };

describe('assets', () => {
  it('needs name, GRZ for a vehicle, and a reading', () => {
    expect(validateAsset({ kind: 'vehicle', name: 'Hilux', regNo: 'GRZ 123 AB', openingReading: 5000 })).toEqual([]);
    expect(validateAsset({ kind: 'vehicle', name: 'Hilux', openingReading: 5000 })[0]).toMatch(/GRZ/);
    expect(validateAsset({ kind: 'genset', name: 'Genset 20kVA', openingReading: 0 })).toEqual([]);
    expect(validateAsset({ kind: 'genset', name: 'G', openingReading: -1 }).length).toBe(2);
  });
});

describe('trips', () => {
  it('accepts a good journey', () => expect(validateTrip(good, veh, [], '2026-03-05')).toEqual([]));
  it('refuses a meter that goes back or does not move', () => {
    expect(validateTrip({ ...good, start: 900, finish: 950 }, veh, [], '2026-03-05')[0]).toMatch(/cannot go back/);
    expect(validateTrip({ ...good, finish: 1000 }, veh, [], '2026-03-05')[0]).toMatch(/more than the start/);
  });
  it('checks against the last journey, ignoring voided ones', () => {
    const t = [trip({ start: 1000, finish: 1100 }), trip({ start: 1100, finish: 1500, voided: true })];
    expect(currentReading(veh, t)).toBe(1100);
    expect(validateTrip({ ...good, start: 1100, finish: 1150 }, veh, t, '2026-03-05')).toEqual([]);
    expect(validateTrip({ ...good, start: 1050, finish: 1150 }, veh, t, '2026-03-05')[0]).toMatch(/1100/);
  });
  it('refuses a future date and missing names', () => {
    expect(validateTrip({ ...good, date: '2026-04-01' }, veh, [], '2026-03-05')[0]).toMatch(/future/);
    expect(validateTrip({ ...good, driver: '', authorisedBy: '', to: '' }, veh, [], '2026-03-05').length).toBe(3);
  });
  it('a genset needs no From/To but a reason and operator', () => {
    expect(validateTrip({ date: '2026-03-02', purpose: 'Power cut', driver: 'Mr Op', authorisedBy: 'Deputy', start: 50, finish: 53.5 }, gen, [], '2026-03-05')).toEqual([]);
  });
  it('marks an unrecorded gap before a journey', () => {
    const t = [trip({ id: 'a', start: 1000, finish: 1100 }), trip({ id: 'b', start: 1130, finish: 1140, date: '2026-03-02' })];
    expect(gapBefore(veh, [t[0]], 1130)).toBe(30);
    expect(buildLog(veh, t).map(r => r.gap)).toEqual([0, 30]);
  });
  it('parses typed numbers', () => {
    expect(parseNum('1 250,5')).toBe(1250.5);
    expect(parseNum('abc')).toBeNaN();
  });
});

describe('fuel', () => {
  it('needs a coupon and litres, and spots a repeated coupon', () => {
    expect(validateFuel({ date: '2026-03-02', couponNo: 'C-77', litres: '40' }, '2026-03-05')).toEqual([]);
    expect(validateFuel({ date: '2026-03-02', couponNo: '', litres: 0 }, '2026-03-05').length).toBe(2);
    expect(hasCoupon([fuel({ couponNo: 'c-77' })], ' C-77 ')).toBe(true);
    expect(hasCoupon([fuel({ couponNo: 'C-77', voided: true })], 'C-77')).toBe(false);
  });
  it('works out km per litre tank to tank, litres per hour for a genset', () => {
    const fills = [
      fuel({ id: '1', reading: 1000, litres: 40, tankFull: true }),
      fuel({ id: '2', reading: 1200, litres: 10, tankFull: false, date: '2026-03-03' }),
      fuel({ id: '3', reading: 1400, litres: 30, tankFull: true, date: '2026-03-05' }),
    ];
    // 400 km on 10 + 30 litres
    expect(consumption(veh, fills)).toEqual([{ date: '2026-03-05', litres: 40, used: 400, rate: 10 }]);
    expect(consumption(gen, [fuel({ reading: 10, litres: 5 }), fuel({ reading: 30, litres: 40, date: '2026-03-04' })])[0].rate).toBe(2);
  });
  it('needs two full tanks with readings', () => expect(consumption(veh, [fuel({ reading: 5 })])).toEqual([]));
});

describe('service', () => {
  const svc = (reading: number, voided = false): FleetService => ({ id: 's', assetId: 'A', date: '2026-02-01', type: 'Oil change', reading, voided, recordedBy: 'u', recordedByName: 'u' });
  it('needs a date and what was done', () => {
    expect(validateService({ date: '2026-03-02', type: 'Oil change' }, '2026-03-05')).toEqual([]);
    expect(validateService({ date: '', type: '' }, '2026-03-05').length).toBe(2);
  });
  it('counts the next service from the last one', () => {
    const a = { serviceEvery: 5000, openingReading: 10000 };
    expect(serviceStatus(a, [], 12000)).toMatchObject({ state: 'ok', dueAt: 15000, remaining: 3000 });
    expect(serviceStatus(a, [svc(12000)], 16800)).toMatchObject({ state: 'soon', dueAt: 17000 });
    expect(serviceStatus(a, [svc(12000)], 17500).state).toBe('overdue');
    expect(serviceStatus(a, [svc(12000, true)], 14000).dueAt).toBe(15000);
    expect(serviceStatus({ openingReading: 0 }, [], 5).state).toBe('none');
  });
});

describe('totals', () => {
  it('adds distance, litres and money for a period, skipping voided lines', () => {
    const t = [trip({ distance: 50 }), trip({ distance: 20, date: '2026-04-01' }), trip({ distance: 99, voided: true })];
    const f = [fuel({ litres: 30, amount: 900 }), fuel({ litres: 10, voided: true })];
    expect(totals(t, f, '2026-03-01', '2026-03-31')).toEqual({ journeys: 1, distance: 50, litres: 30, spent: 900 });
    expect(totals(t, f).distance).toBe(70);
  });
});

describe('the paper sheet', () => {
  it('puts the day\'s fuel and service beside its journey, and gives other days their own row', () => {
    const log = buildLog(veh, [trip({ date: '2026-03-02', start: 1000, finish: 1060, distance: 60 }), trip({ id: 'v', date: '2026-03-04', start: 1060, finish: 1070, distance: 10, voided: true, voidReason: 'typo' })]);
    const rows = sheetRows(
      log,
      [fuel({ date: '2026-03-02', litres: 40, couponNo: 'C1' }), fuel({ id: 'f2', date: '2026-03-03', litres: 5, couponNo: 'C2', tankFull: false })],
      [{ id: 's', assetId: 'A', date: '2026-03-02', type: 'Greasing', recordedBy: 'u', recordedByName: 'u' }],
    );
    expect(rows.map(r => r.date)).toEqual(['2026-03-02', '2026-03-03', '2026-03-04']);
    expect(rows[0]).toMatchObject({ km: 60, fuel: '40 L (tank full) · coupon C1', service: 'Greasing' });
    expect(rows[1]).toMatchObject({ purpose: '', km: null, fuel: '5 L (used) · coupon C2' });
    expect(rows[2]).toMatchObject({ voided: true, km: null, purpose: 'VOID – typo' });
  });
});
