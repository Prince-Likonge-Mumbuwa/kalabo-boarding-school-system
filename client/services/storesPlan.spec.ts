import { describe, expect, it } from 'vitest';
import {
  applyMovement, buildLedger, canMoveTo, hasDuplicate, isIsoDate, ledgerCsv, ledgerDate, ledgerMismatch,
  parseQty, requisitionNumber, round2, stockState, stockValue, summarise, validateItem, validateMovement, validateRequisition,
} from './storesPlan';
import type { StoreItem, StoreMovement } from '@/types/stores';

const item = (o: Partial<StoreItem> = {}): StoreItem => ({
  id: 'i1', name: 'Mealie meal', unit: 'bags', department: 'Boarding', maxLevel: 0, reorderLevel: 0, minLevel: 0,
  onHand: 10, lastPrice: 295, active: true, ...o,
});
const mv = (o: Partial<StoreMovement>): StoreMovement => ({
  id: 'm', itemId: 'i1', itemName: 'Mealie meal', type: 'receipt', quantity: 1, unitPrice: 0, date: '2024-02-09',
  balanceAfter: 0, recordedBy: 'u', recordedByName: 'U', ...o,
});

describe('numbers and dates', () => {
  it('parses quantities from text or numbers', () => {
    expect(parseQty('1,250')).toBe(1250);
    expect(parseQty(' 2.5 ')).toBe(2.5);
    expect(parseQty('')).toBeNull();
    expect(parseQty('abc')).toBeNull();
    expect(parseQty(NaN)).toBeNull();
    expect(parseQty(0.1 + 0.2)).toBe(0.3);
  });
  it('knows real calendar days', () => {
    expect(isIsoDate('2024-02-29')).toBe(true);
    expect(isIsoDate('2026-02-29')).toBe(false);
    expect(isIsoDate('2026-02-31')).toBe(false);
    expect(isIsoDate('9.02.2024')).toBe(false);
    expect(isIsoDate(undefined)).toBe(false);
  });
  it('prints dates like the paper sheet', () => {
    expect(ledgerDate('2024-02-09')).toBe('09.02.2024');
  });
});

describe('validateMovement', () => {
  const today = '2026-12-03';
  it('accepts a normal receipt and issue', () => {
    expect(validateMovement(item(), { type: 'receipt', quantity: 5, unitPrice: 300, date: '2026-12-01' }, today).ok).toBe(true);
    expect(validateMovement(item(), { type: 'issue', quantity: 10, date: '2026-12-01' }, today).ok).toBe(true);
  });
  it('refuses to issue more than is in stock', () => {
    const r = validateMovement(item({ onHand: 3 }), { type: 'issue', quantity: 4, date: '2026-12-01' }, today);
    expect(r.ok).toBe(false);
    expect(r.errors[0]).toMatch(/Only 3 in stock/);
    expect(validateMovement(item({ onHand: 3 }), { type: 'writeoff', quantity: 4, date: '2026-12-01' }, today).ok).toBe(false);
  });
  it('refuses zero, negative, missing quantities and bad dates', () => {
    for (const q of [0, -1, '', 'x']) expect(validateMovement(item(), { type: 'issue', quantity: q, date: '2026-12-01' }, today).ok).toBe(false);
    expect(validateMovement(item(), { type: 'issue', quantity: 1, date: '2026-12-04' }, today).errors.join()).toMatch(/future/);
    expect(validateMovement(item(), { type: 'issue', quantity: 1, date: 'nope' }, today).ok).toBe(false);
  });
  it('needs a price on a receipt, but allows 0 for a donation', () => {
    expect(validateMovement(item(), { type: 'receipt', quantity: 1, unitPrice: -5, date: '2026-12-01' }, today).ok).toBe(false);
    expect(validateMovement(item(), { type: 'receipt', quantity: 1, unitPrice: 0, date: '2026-12-01' }, today).ok).toBe(true);
    expect(validateMovement(item(), { type: 'receipt', quantity: 1, unitPrice: 'x', date: '2026-12-01' }, today).ok).toBe(false);
  });
  it('refuses a switched-off item', () => {
    expect(validateMovement(item({ active: false }), { type: 'receipt', quantity: 1, unitPrice: 1, date: '2026-12-01' }, today).ok).toBe(false);
  });
});

describe('applyMovement and value', () => {
  it('adds receipts and takes off issues and write-offs', () => {
    expect(applyMovement({ onHand: 10, lastPrice: 295 }, { type: 'receipt', quantity: 64, unitPrice: 310 })).toEqual({ onHand: 74, lastPrice: 310 });
    expect(applyMovement({ onHand: 74, lastPrice: 310 }, { type: 'issue', quantity: 9 })).toEqual({ onHand: 65, lastPrice: 310 });
    expect(applyMovement({ onHand: 65, lastPrice: 310 }, { type: 'writeoff', quantity: 5 })).toEqual({ onHand: 60, lastPrice: 310 });
  });
  it('does not drift on decimals', () => {
    expect(applyMovement({ onHand: 0.1, lastPrice: 1 }, { type: 'receipt', quantity: 0.2, unitPrice: 1 }).onHand).toBe(0.3);
  });
  it('values stock at the latest price', () => {
    expect(stockValue({ onHand: 65, lastPrice: 310 })).toBe(20150);
    expect(round2(1.005 * 100)).toBe(100.5);
  });
});

describe('stockState', () => {
  it('flags out, low and ok', () => {
    expect(stockState({ onHand: 0, reorderLevel: 5, minLevel: 0 })).toBe('out');
    expect(stockState({ onHand: 5, reorderLevel: 5, minLevel: 0 })).toBe('low');
    expect(stockState({ onHand: 2, reorderLevel: 0, minLevel: 3 })).toBe('low');
    expect(stockState({ onHand: 6, reorderLevel: 5, minLevel: 0 })).toBe('ok');
    expect(stockState({ onHand: 1, reorderLevel: 0, minLevel: 0 })).toBe('ok');
  });
});

describe('validateItem and duplicates', () => {
  it('needs name, unit and department', () => {
    expect(validateItem({ name: 'Salt', unit: 'kg', department: 'Boarding' }).ok).toBe(true);
    expect(validateItem({ name: '', unit: 'kg', department: 'Boarding' }).ok).toBe(false);
    expect(validateItem({ name: 'Salt', unit: ' ', department: 'Boarding' }).ok).toBe(false);
    expect(validateItem({ name: 'Salt', unit: 'kg', department: '' }).ok).toBe(false);
  });
  it('checks stock levels', () => {
    expect(validateItem({ name: 'Salt', unit: 'kg', department: 'B', minLevel: -1 }).ok).toBe(false);
    expect(validateItem({ name: 'Salt', unit: 'kg', department: 'B', minLevel: 10, maxLevel: 5 }).ok).toBe(false);
    expect(validateItem({ name: 'Salt', unit: 'kg', department: 'B', minLevel: 1, reorderLevel: 2, maxLevel: 50 }).ok).toBe(true);
  });
  it('treats spacing and case as the same item, but only within a department', () => {
    const list = [item({ id: 'a', name: 'Box files', department: 'Administration' })];
    expect(hasDuplicate(list, '  BOX   FILES ', 'Administration')).toBe(true);
    expect(hasDuplicate(list, 'Box files', 'OVC Materials')).toBe(false);
    expect(hasDuplicate(list, 'Box files', 'Administration', 'a')).toBe(false);
  });
});

describe('requisitions', () => {
  it('only moves forward along the allowed path', () => {
    expect(canMoveTo('pending', 'approved')).toBe(true);
    expect(canMoveTo('pending', 'rejected')).toBe(true);
    expect(canMoveTo('approved', 'issued')).toBe(true);
    expect(canMoveTo('pending', 'issued')).toBe(false); // cannot skip approval
    expect(canMoveTo('rejected', 'approved')).toBe(false);
    expect(canMoveTo('issued', 'cancelled')).toBe(false);
  });
  it('validates a request', () => {
    expect(validateRequisition(item(), { kind: 'issue', quantity: 2, purpose: 'Supper' }).ok).toBe(true);
    expect(validateRequisition(undefined, { kind: 'issue', quantity: 2, purpose: 'Supper' }).ok).toBe(false);
    expect(validateRequisition(item({ onHand: 1 }), { kind: 'issue', quantity: 2, purpose: 'Supper' }).ok).toBe(false);
    expect(validateRequisition(item(), { kind: 'issue', quantity: 2, purpose: ' ' }).ok).toBe(false);
    expect(validateRequisition(item(), { kind: 'writeoff', quantity: 1, purpose: '' }).errors[0]).toMatch(/why/);
  });
  it('numbers requisitions', () => expect(requisitionNumber(2026, 7)).toBe('REQ-2026-0007'));
});

describe('buildLedger', () => {
  const lines = [
    mv({ id: '3', type: 'issue', quantity: 9, date: '2024-02-28', issuedTo: 'Kitchen' }),
    mv({ id: '1', type: 'receipt', quantity: 67, unitPrice: 295, date: '2024-02-09', grvNumber: 'GRV-1' }),
    mv({ id: '2', type: 'issue', quantity: 2, date: '2024-02-11', requisitionNumber: 'REQ-2024-0001' }),
  ];
  it('orders by date and works the balance out from zero', () => {
    const l = buildLedger(lines);
    expect(l.rows.map(r => r.id)).toEqual(['1', '2', '3']);
    expect(l.rows.map(r => r.balance)).toEqual([67, 65, 56]);
    expect(l.totalReceipts).toBe(67);
    expect(l.totalIssues).toBe(11);
    expect(l.closing).toBe(56);
    expect(l.rows[0].value).toBe(19765);
    expect(l.rows[1].grv).toBe('REQ-2024-0001');
  });
  it('breaks same-day ties by entry time', () => {
    const a = mv({ id: 'a', type: 'receipt', quantity: 5, date: '2024-03-01', createdAt: new Date(2) });
    const b = mv({ id: 'b', type: 'issue', quantity: 5, date: '2024-03-01', createdAt: new Date(1) });
    // the issue was entered first, so it would have gone below zero: the sheet shows the truth it stored
    expect(buildLedger([a, b]).rows.map(r => r.id)).toEqual(['b', 'a']);
  });
  it('detects an item whose balance disagrees with its ledger', () => {
    expect(ledgerMismatch(item({ onHand: 56 }), 56)).toBe(false);
    expect(ledgerMismatch(item({ onHand: 57 }), 56)).toBe(true);
  });
  it('exports a CSV with quoted commas', () => {
    const csv = ledgerCsv({ name: 'Salt, fine', unit: 'kg', department: 'Boarding' }, buildLedger(lines).rows);
    expect(csv).toContain('"Salt, fine"');
    expect(csv.split('\r\n')[3]).toContain('RECEIPT');
    expect(csv).toContain('09.02.2024,GRV-1');
  });
  it('handles an empty ledger', () => {
    expect(buildLedger([])).toEqual({ rows: [], totalReceipts: 0, totalIssues: 0, closing: 0 });
  });
});

describe('summarise', () => {
  it('counts and values only active items', () => {
    const s = summarise([
      item({ id: '1', onHand: 10, lastPrice: 10, reorderLevel: 20 }),
      item({ id: '2', onHand: 0 }),
      item({ id: '3', onHand: 5, lastPrice: 100, active: false }),
    ]);
    expect(s).toEqual({ count: 2, totalValue: 100, low: 1, out: 1 });
  });
});
