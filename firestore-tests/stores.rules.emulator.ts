// School stores rules (run with `pnpm test:rules`).
//  - the ledger (stores_movements) is written once and never changed or deleted
//  - only an admin (Head / Deputy) approves a requisition, in their own name
//  - only the stores officer issues an approved requisition
//  - an ordinary teacher can ask for stock and see only their own requests
//  - stock items are never deleted and never start with stock in them
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, getDocs, collection, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-kalabo-stores',
    firestore: { rules: readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8085 },
  });
});
afterAll(async () => { await env?.cleanup(); });

const item = { name: 'Mealie meal', unit: 'bags', department: 'Boarding', onHand: 20, lastPrice: 300, active: true };
const reqDoc = (status: string, extra: Record<string, unknown> = {}) => ({
  number: 'REQ-2026-0001', kind: 'issue', itemId: 'I1', itemName: 'Mealie meal', unit: 'bags', quantity: 5,
  purpose: 'Supper', requestedFor: 'Boarding', status, requestedBy: 'T1', requestedByName: 'Teacher One', ...extra,
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/ADMIN'), { userType: 'admin', fullName: 'Head' });
    await setDoc(doc(db, 'users/T1'), { userType: 'teacher', fullName: 'Teacher One' });
    await setDoc(doc(db, 'users/T2'), { userType: 'teacher', fullName: 'Teacher Two' });
    await setDoc(doc(db, 'users/OFF'), { userType: 'teacher', fullName: 'Mr Store' });
    await setDoc(doc(db, 'users/OLD'), { userType: 'teacher', fullName: 'Former Officer' });
    await setDoc(doc(db, 'staff_roles/OFF__stores-officer'), { teacherId: 'OFF', role: 'stores-officer', status: 'active' });
    await setDoc(doc(db, 'staff_roles/OLD__stores-officer'), { teacherId: 'OLD', role: 'stores-officer', status: 'ended' });
    await setDoc(doc(db, 'stores_items/I1'), item);
    await setDoc(doc(db, 'stores_movements/M1'), { itemId: 'I1', type: 'receipt', quantity: 20, date: '2026-01-05', recordedBy: 'OFF' });
    await setDoc(doc(db, 'stores_requisitions/R1'), reqDoc('pending'));
    await setDoc(doc(db, 'stores_requisitions/R2'), reqDoc('approved', { requestedBy: 'T2' }));
  });
});

const as = (uid: string) => env.authenticatedContext(uid).firestore();
const signedOut = () => env.unauthenticatedContext().firestore();

describe('the stores officer role', () => {
  it('only an admin can give or take it away', async () => {
    await assertSucceeds(setDoc(doc(as('ADMIN'), 'staff_roles/T1__stores-officer'), { teacherId: 'T1', role: 'stores-officer', status: 'active' }));
    await assertFails(setDoc(doc(as('T1'), 'staff_roles/T1__stores-officer'), { teacherId: 'T1', role: 'stores-officer', status: 'active' }));
    await assertFails(updateDoc(doc(as('OFF'), 'staff_roles/OLD__stores-officer'), { status: 'active' }));
  });
});

describe('stock items', () => {
  it('staff can read, others cannot; signed-out never', async () => {
    await assertSucceeds(getDoc(doc(as('T1'), 'stores_items/I1')));
    await assertFails(getDoc(doc(signedOut(), 'stores_items/I1')));
  });
  it('the officer and admin create an empty item; nobody else does', async () => {
    const fresh = { name: 'Salt', unit: 'kg', department: 'Boarding', onHand: 0, lastPrice: 0, active: true };
    await assertSucceeds(setDoc(doc(as('OFF'), 'stores_items/I2'), fresh));
    await assertSucceeds(setDoc(doc(as('ADMIN'), 'stores_items/I3'), fresh));
    await assertFails(setDoc(doc(as('T1'), 'stores_items/I4'), fresh));
    await assertFails(setDoc(doc(as('OLD'), 'stores_items/I5'), fresh)); // role ended
    await assertFails(setDoc(doc(as('OFF'), 'stores_items/I6'), { ...fresh, onHand: 50 })); // stock must come in as a receipt
  });
  it('a teacher cannot change a balance; the officer cannot make it negative', async () => {
    await assertFails(updateDoc(doc(as('T1'), 'stores_items/I1'), { onHand: 999 }));
    await assertSucceeds(updateDoc(doc(as('OFF'), 'stores_items/I1'), { onHand: 15 }));
    await assertFails(updateDoc(doc(as('OFF'), 'stores_items/I1'), { onHand: -1 }));
  });
  it('items are never deleted', async () => {
    await assertFails(deleteDoc(doc(as('ADMIN'), 'stores_items/I1')));
    await assertFails(deleteDoc(doc(as('OFF'), 'stores_items/I1')));
  });
});

describe('the ledger', () => {
  const line = (uid: string, extra: Record<string, unknown> = {}) => ({
    itemId: 'I1', type: 'issue', quantity: 5, date: '2026-02-01', recordedBy: uid, ...extra,
  });
  it('is readable by stores staff only', async () => {
    await assertSucceeds(getDoc(doc(as('OFF'), 'stores_movements/M1')));
    await assertSucceeds(getDoc(doc(as('ADMIN'), 'stores_movements/M1')));
    await assertFails(getDoc(doc(as('T1'), 'stores_movements/M1')));
  });
  it('lines are added in the writer\'s own name, with a positive quantity', async () => {
    await assertSucceeds(setDoc(doc(as('OFF'), 'stores_movements/M2'), line('OFF')));
    await assertFails(setDoc(doc(as('OFF'), 'stores_movements/M3'), line('ADMIN'))); // someone else's name
    await assertFails(setDoc(doc(as('OFF'), 'stores_movements/M4'), line('OFF', { quantity: 0 })));
    await assertFails(setDoc(doc(as('OFF'), 'stores_movements/M5'), line('OFF', { quantity: -3 })));
    await assertFails(setDoc(doc(as('OFF'), 'stores_movements/M6'), line('OFF', { type: 'gift' })));
    await assertFails(setDoc(doc(as('T1'), 'stores_movements/M7'), line('T1')));
  });
  it('a line can never be edited or deleted — not even by the admin', async () => {
    for (const uid of ['OFF', 'ADMIN']) {
      await assertFails(updateDoc(doc(as(uid), 'stores_movements/M1'), { quantity: 1 }));
      await assertFails(deleteDoc(doc(as(uid), 'stores_movements/M1')));
    }
  });
});

describe('requisitions', () => {
  it('anyone signed in can ask, in their own name, as pending', async () => {
    await assertSucceeds(setDoc(doc(as('T1'), 'stores_requisitions/N1'), reqDoc('pending')));
    await assertFails(setDoc(doc(as('T1'), 'stores_requisitions/N2'), reqDoc('pending', { requestedBy: 'T2' })));
    await assertFails(setDoc(doc(as('T1'), 'stores_requisitions/N3'), reqDoc('approved'))); // cannot approve itself
    await assertFails(setDoc(doc(as('T1'), 'stores_requisitions/N4'), reqDoc('pending', { quantity: 0 })));
    await assertFails(setDoc(doc(signedOut(), 'stores_requisitions/N5'), reqDoc('pending')));
  });
  it('a teacher sees only their own; staff see all', async () => {
    await assertSucceeds(getDoc(doc(as('T1'), 'stores_requisitions/R1')));
    await assertFails(getDoc(doc(as('T1'), 'stores_requisitions/R2')));
    await assertSucceeds(getDocs(query(collection(as('T1'), 'stores_requisitions'), where('requestedBy', '==', 'T1'))));
    await assertFails(getDocs(collection(as('T1'), 'stores_requisitions')));
    await assertSucceeds(getDocs(collection(as('OFF'), 'stores_requisitions')));
    await assertSucceeds(getDocs(collection(as('ADMIN'), 'stores_requisitions')));
  });
  const approve = (uid: string, extra: Record<string, unknown> = {}) => ({
    status: 'approved', decidedBy: uid, decidedByName: 'Head', decidedAt: serverTimestamp(), decisionNote: null, ...extra,
  });
  it('only an admin approves or rejects, in their own name', async () => {
    await assertSucceeds(updateDoc(doc(as('ADMIN'), 'stores_requisitions/R1'), approve('ADMIN')));
    await assertFails(updateDoc(doc(as('OFF'), 'stores_requisitions/R1'), approve('OFF'))); // the officer cannot approve
    await assertFails(updateDoc(doc(as('T1'), 'stores_requisitions/R1'), approve('T1'))); // nor the requester
    await assertFails(updateDoc(doc(as('ADMIN'), 'stores_requisitions/R1'), approve('OFF'))); // not someone else's name
    await assertFails(updateDoc(doc(as('ADMIN'), 'stores_requisitions/R1'), approve('ADMIN', { quantity: 500 }))); // cannot change the amount
  });
  it('an admin can turn a request down with a reason', async () => {
    await assertSucceeds(updateDoc(doc(as('ADMIN'), 'stores_requisitions/R1'), { ...approve('ADMIN'), status: 'rejected', decisionNote: 'Not for school use' }));
  });
  it('an approval cannot be decided again', async () => {
    await assertFails(updateDoc(doc(as('ADMIN'), 'stores_requisitions/R2'), { ...approve('ADMIN'), status: 'rejected' }));
  });
  const issue = (uid: string, extra: Record<string, unknown> = {}) => ({
    status: 'issued', issuedBy: uid, issuedByName: 'Mr Store', issuedAt: serverTimestamp(), movementId: 'M9', ...extra,
  });
  it('only the officer issues, and only what is approved', async () => {
    await assertSucceeds(updateDoc(doc(as('OFF'), 'stores_requisitions/R2'), issue('OFF')));
    await assertFails(updateDoc(doc(as('ADMIN'), 'stores_requisitions/R2'), issue('ADMIN'))); // approver and issuer are different people
    await assertFails(updateDoc(doc(as('T2'), 'stores_requisitions/R2'), issue('T2')));
    await assertFails(updateDoc(doc(as('OLD'), 'stores_requisitions/R2'), issue('OLD'))); // role ended
    await assertFails(updateDoc(doc(as('OFF'), 'stores_requisitions/R1'), issue('OFF'))); // still pending: not approved yet
    await assertFails(updateDoc(doc(as('OFF'), 'stores_requisitions/R2'), issue('ADMIN'))); // not someone else's name
  });
  it('the requester (or admin) can cancel before it is issued', async () => {
    const cancel = { status: 'cancelled', decisionNote: null, decidedAt: serverTimestamp() };
    await assertSucceeds(updateDoc(doc(as('T1'), 'stores_requisitions/R1'), cancel));
    await assertFails(updateDoc(doc(as('T1'), 'stores_requisitions/R2'), cancel)); // not theirs
    await assertSucceeds(updateDoc(doc(as('ADMIN'), 'stores_requisitions/R2'), cancel));
  });
  it('are never deleted', async () => {
    await assertFails(deleteDoc(doc(as('ADMIN'), 'stores_requisitions/R1')));
    await assertFails(deleteDoc(doc(as('T1'), 'stores_requisitions/R1')));
  });
});

describe('requisition counter', () => {
  it('starts at 1 and only ever goes up by one', async () => {
    await assertSucceeds(setDoc(doc(as('T1'), 'stores_counters/2026'), { seq: 1 }));
    await assertSucceeds(updateDoc(doc(as('T2'), 'stores_counters/2026'), { seq: 2 }));
    await assertFails(updateDoc(doc(as('T2'), 'stores_counters/2026'), { seq: 9 }));
    await assertFails(updateDoc(doc(as('T2'), 'stores_counters/2026'), { seq: 1 }));
    await assertFails(setDoc(doc(as('T1'), 'stores_counters/2027'), { seq: 50 }));
  });
});
