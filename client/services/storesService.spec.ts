// The stores service, end to end, against an in-memory Firestore: receive,
// request, approve, issue — and every way that must be refused.
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => await import('../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {} }));

import { getDocData, resetStore, store } from '../test/fakeFirestore';
import {
  assignStoresOfficer, cancelRequisition, createRequisition, decideRequisition, endStoresOfficer, isStoresOfficer,
  issueRequisition, listAllRequisitions, listItems, listMovements, listMyRequisitions, listStoresOfficers, recordReceipt,
  saveItem, setItemActive,
} from './storesService';
import { buildLedger, ledgerMismatch } from './storesPlan';

const officer = { uid: 'OFF', name: 'Mr Store' };
const head = { uid: 'HEAD', name: 'Head Teacher' };
const teacher = { uid: 'T1', name: 'Ms Teacher' };

const itemDoc = (id: string) => getDocData('stores_items', id) as any;
const rows = (col: string) => [...(store.get(col)?.entries() ?? [])].map(([id, d]) => ({ id, ...(d as any) }));

async function newItem(name = 'Mealie meal') {
  return saveItem({ name, unit: 'bags', department: 'Boarding', reorderLevel: 5 }, await listItems(), officer);
}

beforeEach(() => resetStore({}));

describe('role', () => {
  it('assign, check and end the stores officer', async () => {
    expect(await isStoresOfficer('T9')).toBe(false);
    await assignStoresOfficer({ id: 'T9', name: 'Mr Nine' }, head);
    expect(await isStoresOfficer('T9')).toBe(true);
    expect((await listStoresOfficers())[0]).toMatchObject({ teacherId: 'T9', status: 'active' });
    await endStoresOfficer('T9', head);
    expect(await isStoresOfficer('T9')).toBe(false);
    expect(await isStoresOfficer(undefined)).toBe(false);
  });
});

describe('items', () => {
  it('creates an item with nothing on hand and blocks a duplicate', async () => {
    const id = await newItem();
    expect(itemDoc(id)).toMatchObject({ name: 'Mealie meal', onHand: 0, lastPrice: 0, active: true, department: 'Boarding' });
    await expect(saveItem({ name: ' MEALIE  MEAL', unit: 'bags', department: 'Boarding' }, await listItems(), officer)).rejects.toThrow(/already in Boarding/);
    // the same name in another department is a different ledger sheet
    await expect(saveItem({ name: 'Mealie meal', unit: 'bags', department: 'OVC Materials' }, await listItems(), officer)).resolves.toBeTruthy();
  });
  it('edits without touching the balance, and switches off', async () => {
    const id = await newItem();
    await recordReceipt({ itemId: id, quantity: 10, unitPrice: 295, date: '2024-02-09' }, officer);
    await saveItem({ name: 'Mealie meal (roller)', unit: 'bags', department: 'Boarding' }, await listItems(), officer, id);
    expect(itemDoc(id)).toMatchObject({ name: 'Mealie meal (roller)', onHand: 10, lastPrice: 295 });
    await setItemActive(id, false, officer);
    await expect(recordReceipt({ itemId: id, quantity: 1, unitPrice: 1, date: '2024-02-10' }, officer)).rejects.toThrow(/switched off/);
  });
  it('refuses an invalid item', async () => {
    await expect(saveItem({ name: '', unit: 'bags', department: 'Boarding' }, [], officer)).rejects.toThrow(/name/);
  });
});

describe('receipts', () => {
  it('adds stock, sets the price and writes a ledger line', async () => {
    const id = await newItem();
    await recordReceipt({ itemId: id, quantity: '67', unitPrice: 295, date: '2024-02-09', grvNumber: 'GRV-1', supplier: 'Zambeef' }, officer);
    expect(itemDoc(id)).toMatchObject({ onHand: 67, lastPrice: 295 });
    const [m] = await listMovements(id);
    expect(m).toMatchObject({ type: 'receipt', quantity: 67, balanceAfter: 67, grvNumber: 'GRV-1', recordedBy: 'OFF', date: '2024-02-09' });
  });
  it('refuses bad input and writes nothing', async () => {
    const id = await newItem();
    await expect(recordReceipt({ itemId: id, quantity: 0, unitPrice: 1, date: '2024-02-09' }, officer)).rejects.toThrow();
    await expect(recordReceipt({ itemId: id, quantity: 1, unitPrice: -1, date: '2024-02-09' }, officer)).rejects.toThrow();
    await expect(recordReceipt({ itemId: id, quantity: 1, unitPrice: 1, date: '2999-01-01' }, officer)).rejects.toThrow(/future/);
    await expect(recordReceipt({ itemId: 'missing', quantity: 1, unitPrice: 1, date: '2024-02-09' }, officer)).rejects.toThrow(/no longer exists/);
    expect(rows('stores_movements')).toHaveLength(0);
    expect(itemDoc(id).onHand).toBe(0);
  });
});

describe('taking stock out: request → approve → issue', () => {
  async function stocked(qty = 20) {
    const id = await newItem();
    await recordReceipt({ itemId: id, quantity: qty, unitPrice: 300, date: '2024-02-01' }, officer);
    return id;
  }

  it('walks the whole path and the ledger adds up', async () => {
    const id = await stocked();
    const rid = await createRequisition({ itemId: id, quantity: 8, purpose: 'Supper', requestedFor: 'Boys hostel' }, teacher, 2026);
    expect(getDocData('stores_requisitions', rid)).toMatchObject({ number: 'REQ-2026-0001', status: 'pending', quantity: 8, requestedBy: 'T1' });
    expect(itemDoc(id).onHand).toBe(20); // asking takes nothing out

    await decideRequisition(rid, true, head, 'Go ahead');
    expect(getDocData('stores_requisitions', rid)).toMatchObject({ status: 'approved', decidedBy: 'HEAD' });
    expect(itemDoc(id).onHand).toBe(20); // approving takes nothing out either

    await issueRequisition(rid, officer, 'Boys hostel', '2024-02-11');
    expect(itemDoc(id).onHand).toBe(12);
    expect(getDocData('stores_requisitions', rid)).toMatchObject({ status: 'issued', issuedBy: 'OFF' });
    const ledger = buildLedger(await listMovements(id));
    expect(ledger.closing).toBe(12);
    expect(ledger.rows[1]).toMatchObject({ issue: 8, balance: 12, grv: 'REQ-2026-0001' });
    expect(ledgerMismatch({ onHand: itemDoc(id).onHand }, ledger.closing)).toBe(false);
  });

  it('numbers requests one after another', async () => {
    const id = await stocked();
    const a = await createRequisition({ itemId: id, quantity: 1, purpose: 'One' }, teacher, 2026);
    const b = await createRequisition({ itemId: id, quantity: 1, purpose: 'Two' }, teacher, 2026);
    expect(getDocData('stores_requisitions', a)?.number).toBe('REQ-2026-0001');
    expect(getDocData('stores_requisitions', b)?.number).toBe('REQ-2026-0002');
    const c = await createRequisition({ itemId: id, quantity: 1, purpose: 'Next year' }, teacher, 2027);
    expect(getDocData('stores_requisitions', c)?.number).toBe('REQ-2027-0001');
  });

  it('cannot issue before approval, or twice', async () => {
    const id = await stocked();
    const rid = await createRequisition({ itemId: id, quantity: 5, purpose: 'Supper' }, teacher, 2026);
    await expect(issueRequisition(rid, officer)).rejects.toThrow(/not been approved/);
    await decideRequisition(rid, true, head);
    await issueRequisition(rid, officer, undefined, '2024-02-11');
    await expect(issueRequisition(rid, officer)).rejects.toThrow(/Already issued/);
    expect(itemDoc(id).onHand).toBe(15);
    expect(rows('stores_movements')).toHaveLength(2);
  });

  it('a request that was turned down can never be issued', async () => {
    const id = await stocked();
    const rid = await createRequisition({ itemId: id, quantity: 5, purpose: 'Party' }, teacher, 2026);
    await expect(decideRequisition(rid, false, head)).rejects.toThrow(/Say why/);
    await decideRequisition(rid, false, head, 'Not for school use');
    expect(getDocData('stores_requisitions', rid)).toMatchObject({ status: 'rejected', decisionNote: 'Not for school use' });
    await expect(decideRequisition(rid, true, head)).rejects.toThrow(/already rejected/);
    await expect(issueRequisition(rid, officer)).rejects.toThrow();
    expect(itemDoc(id).onHand).toBe(20);
  });

  it('refuses a request for more than is in stock', async () => {
    const id = await stocked(3);
    await expect(createRequisition({ itemId: id, quantity: 4, purpose: 'Supper' }, teacher, 2026)).rejects.toThrow(/Only 3 in stock/);
    expect(rows('stores_requisitions')).toHaveLength(0);
  });

  it('refuses to issue when stock fell after approval, leaving everything unchanged', async () => {
    const id = await stocked(10);
    const r1 = await createRequisition({ itemId: id, quantity: 8, purpose: 'Lunch' }, teacher, 2026);
    const r2 = await createRequisition({ itemId: id, quantity: 8, purpose: 'Dinner' }, teacher, 2026);
    await decideRequisition(r1, true, head);
    await decideRequisition(r2, true, head);
    await issueRequisition(r1, officer, undefined, '2024-02-11');
    await expect(issueRequisition(r2, officer, undefined, '2024-02-11')).rejects.toThrow(/Only 2 in stock/);
    expect(itemDoc(id).onHand).toBe(2);
    expect(getDocData('stores_requisitions', r2)?.status).toBe('approved');
  });

  it('a requester can cancel while waiting, not after it is issued', async () => {
    const id = await stocked();
    const rid = await createRequisition({ itemId: id, quantity: 2, purpose: 'Spare' }, teacher, 2026);
    await cancelRequisition(rid, teacher);
    expect(getDocData('stores_requisitions', rid)?.status).toBe('cancelled');
    const r2 = await createRequisition({ itemId: id, quantity: 2, purpose: 'Spare' }, teacher, 2026);
    await decideRequisition(r2, true, head);
    await issueRequisition(r2, officer, undefined, '2024-02-11');
    await expect(cancelRequisition(r2, teacher)).rejects.toThrow(/already issued/);
  });

  it('a write-off is also approved first, then leaves the balance as a write-off line', async () => {
    const id = await stocked();
    const rid = await createRequisition({ itemId: id, kind: 'writeoff', quantity: 4, purpose: 'Weevils' }, officer, 2026);
    await decideRequisition(rid, true, head);
    await issueRequisition(rid, officer, undefined, '2024-02-12');
    expect(itemDoc(id).onHand).toBe(16);
    const lines = await listMovements(id);
    expect(lines.find(l => l.type === 'writeoff')).toMatchObject({ quantity: 4, note: 'Weevils' });
    expect(buildLedger(lines).closing).toBe(16);
  });

  it('keeps the price on an issue as the latest price', async () => {
    const id = await stocked();
    const rid = await createRequisition({ itemId: id, quantity: 1, purpose: 'Kitchen' }, teacher, 2026);
    await decideRequisition(rid, true, head);
    await issueRequisition(rid, officer, undefined, '2024-02-12');
    expect(itemDoc(id).lastPrice).toBe(300);
    expect((await listMovements(id)).find(l => l.type === 'issue')?.unitPrice).toBe(300);
  });
});

describe('listing requisitions', () => {
  it('a teacher sees only their own; the officer and admin see all', async () => {
    const id = await newItem();
    await recordReceipt({ itemId: id, quantity: 20, unitPrice: 1, date: '2024-02-01' }, officer);
    await createRequisition({ itemId: id, quantity: 1, purpose: 'mine' }, teacher, 2026);
    await createRequisition({ itemId: id, quantity: 1, purpose: 'theirs' }, { uid: 'T2', name: 'Other' }, 2026);
    expect((await listMyRequisitions('T1')).map(r => r.purpose)).toEqual(['mine']);
    expect(await listAllRequisitions()).toHaveLength(2);
  });
});
