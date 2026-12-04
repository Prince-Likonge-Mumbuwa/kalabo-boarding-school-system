// Vehicle and genset log-book rules (run with `pnpm test:rules`).
//  - only the transport officer (active role) and admins read or write the logs
//  - journeys, fuel and service lines are written once; never edited, never deleted
//  - only an admin (Head / Deputy) can VOID a line, with a reason, in their own name
//  - the meter on a journey must go forward; an asset's opening reading never changes
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-kalabo-fleet',
    firestore: { rules: readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8085 },
  });
});
afterAll(async () => { await env?.cleanup(); });

const asset = { kind: 'vehicle', name: 'Toyota Hilux', regNo: 'GRZ 1', meter: 'km', openingReading: 1000, active: true };
const trip = (o: Record<string, unknown> = {}) => ({
  assetId: 'A1', date: '2026-03-02', purpose: 'Collect food', from: 'School', to: 'Mongu', driver: 'Mr D', authorisedBy: 'Head',
  start: 1000, finish: 1060, distance: 60, recordedBy: 'TO', recordedByName: 'Mr Transport', ...o,
});
const voidIt = (o: Record<string, unknown> = {}) => ({ voided: true, voidReason: 'Wrong reading typed', voidedBy: 'ADMIN', voidedByName: 'Head', ...o });

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/ADMIN'), { userType: 'admin', fullName: 'Head' });
    await setDoc(doc(db, 'users/T1'), { userType: 'teacher', fullName: 'Teacher One' });
    await setDoc(doc(db, 'users/TO'), { userType: 'teacher', fullName: 'Mr Transport' });
    await setDoc(doc(db, 'users/OLD'), { userType: 'teacher', fullName: 'Former Officer' });
    await setDoc(doc(db, 'staff_roles/TO__transport-officer'), { teacherId: 'TO', role: 'transport-officer', status: 'active' });
    await setDoc(doc(db, 'staff_roles/OLD__transport-officer'), { teacherId: 'OLD', role: 'transport-officer', status: 'ended' });
    await setDoc(doc(db, 'fleet_assets/A1'), asset);
    await setDoc(doc(db, 'fleet_trips/T1'), trip());
  });
});

const as = (uid: string) => env.authenticatedContext(uid).firestore();
const signedOut = () => env.unauthenticatedContext().firestore();

describe('reading', () => {
  it('only the officer and admins; not teachers, ex-officers or signed-out', async () => {
    await assertSucceeds(getDoc(doc(as('TO'), 'fleet_trips/T1')));
    await assertSucceeds(getDoc(doc(as('ADMIN'), 'fleet_trips/T1')));
    await assertFails(getDoc(doc(as('T1'), 'fleet_trips/T1')));
    await assertFails(getDoc(doc(as('OLD'), 'fleet_trips/T1')));
    await assertFails(getDoc(doc(signedOut(), 'fleet_trips/T1')));
  });
});

describe('assets', () => {
  it('the officer adds one; a teacher or ex-officer cannot', async () => {
    await assertSucceeds(setDoc(doc(as('TO'), 'fleet_assets/A2'), { ...asset, kind: 'genset', name: 'Genset 20kVA', meter: 'hours' }));
    await assertFails(setDoc(doc(as('T1'), 'fleet_assets/A3'), asset));
    await assertFails(setDoc(doc(as('OLD'), 'fleet_assets/A4'), asset));
  });
  it('the opening reading cannot change, and nothing is deleted', async () => {
    await assertSucceeds(updateDoc(doc(as('TO'), 'fleet_assets/A1'), { active: false }));
    await assertFails(updateDoc(doc(as('TO'), 'fleet_assets/A1'), { openingReading: 0 }));
    await assertFails(deleteDoc(doc(as('ADMIN'), 'fleet_assets/A1')));
  });
});

describe('journeys', () => {
  it('the officer records one in their own name; the meter must move forward', async () => {
    await assertSucceeds(setDoc(doc(as('TO'), 'fleet_trips/T2'), trip({ start: 1060, finish: 1090 })));
    await assertFails(setDoc(doc(as('TO'), 'fleet_trips/T3'), trip({ start: 1090, finish: 1090 })));
    await assertFails(setDoc(doc(as('TO'), 'fleet_trips/T4'), trip({ recordedBy: 'ADMIN' }))); // someone else's name
    await assertFails(setDoc(doc(as('T1'), 'fleet_trips/T5'), trip({ recordedBy: 'T1' })));
    await assertFails(setDoc(doc(as('TO'), 'fleet_trips/T6'), trip({ voided: true }))); // cannot be born void
  });
  it('is never edited or deleted by the officer', async () => {
    await assertFails(updateDoc(doc(as('TO'), 'fleet_trips/T1'), { finish: 1100 }));
    await assertFails(deleteDoc(doc(as('TO'), 'fleet_trips/T1')));
    await assertFails(deleteDoc(doc(as('ADMIN'), 'fleet_trips/T1')));
  });
});

describe('voiding', () => {
  it('an admin voids in their own name with a reason', async () => {
    await assertSucceeds(updateDoc(doc(as('ADMIN'), 'fleet_trips/T1'), voidIt()));
  });
  it('the officer cannot; a short reason or another name is refused; no other field may change', async () => {
    await assertFails(updateDoc(doc(as('TO'), 'fleet_trips/T1'), voidIt({ voidedBy: 'TO' })));
    await assertFails(updateDoc(doc(as('ADMIN'), 'fleet_trips/T1'), voidIt({ voidReason: 'no' })));
    await assertFails(updateDoc(doc(as('ADMIN'), 'fleet_trips/T1'), voidIt({ voidedBy: 'SOMEONE' })));
    await assertFails(updateDoc(doc(as('ADMIN'), 'fleet_trips/T1'), voidIt({ finish: 5000 })));
  });
  it('a line is voided once', async () => {
    await assertSucceeds(updateDoc(doc(as('ADMIN'), 'fleet_trips/T1'), voidIt()));
    await assertFails(updateDoc(doc(as('ADMIN'), 'fleet_trips/T1'), voidIt({ voidReason: 'Voided again later' })));
  });
});

describe('fuel and service', () => {
  it('the officer records a coupon and a service', async () => {
    await assertSucceeds(setDoc(doc(as('TO'), 'fleet_fuel/F1'), { assetId: 'A1', date: '2026-03-02', couponNo: 'C-100', litres: 40, tankFull: true, recordedBy: 'TO' }));
    await assertFails(setDoc(doc(as('TO'), 'fleet_fuel/F2'), { assetId: 'A1', date: '2026-03-02', couponNo: 'C-101', litres: 0, recordedBy: 'TO' }));
    await assertSucceeds(setDoc(doc(as('TO'), 'fleet_services/S1'), { assetId: 'A1', date: '2026-03-03', type: 'Oil change', recordedBy: 'TO' }));
    await assertFails(setDoc(doc(as('T1'), 'fleet_services/S2'), { assetId: 'A1', date: '2026-03-03', type: 'Oil change', recordedBy: 'T1' }));
  });
});
