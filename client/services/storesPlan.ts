// @/services/storesPlan.ts
//
// The stores rules, with no Firestore in them, so they can be tested.
//
//   balance  = opening + receipts − issues − write-offs   (never below 0)
//   value    = balance × latest price                      (K)
//
// A line of the ledger is never changed. A mistake is put right with a
// new line, so the book always tells the true story.

import type {
  MovementType,
  RequisitionKind,
  RequisitionStatus,
  StoreItem,
  StoreMovement,
  StoreRequisition,
} from '@/types/stores';

export type StockState = 'out' | 'low' | 'ok';

const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** Money and quantities are kept to 2 decimals so 0.1 + 0.2 stays 0.3. */
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function parseQty(raw: unknown): number | null {
  if (typeof raw === 'string') {
    const s = raw.trim().replace(/,/g, '');
    if (s === '') return null;
    raw = Number(s);
  }
  return isNum(raw) ? round2(raw) : null;
}

/** `YYYY-MM-DD` that is a real calendar day (rejects 2026-02-31). */
export function isIsoDate(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export const todayIso = (now = new Date()) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
};

/** Ledger date as the paper sheet shows it: 09.02.2024. */
export const ledgerDate = (iso: string) => (isIsoDate(iso) ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : iso);

/** What a move does to the balance. */
export const signOf = (t: MovementType) => (t === 'receipt' ? 1 : -1);

export interface MovementCheck {
  ok: boolean;
  errors: string[];
}

/** Check a receipt / issue / write-off against the item's current balance. */
export function validateMovement(
  item: Pick<StoreItem, 'onHand' | 'active'>,
  m: { type: MovementType; quantity: unknown; unitPrice?: unknown; date: unknown },
  today = todayIso(),
): MovementCheck {
  const errors: string[] = [];
  const q = parseQty(m.quantity);
  if (q === null || q <= 0) errors.push('Enter a quantity greater than zero.');
  if (!isIsoDate(m.date)) errors.push('Enter a valid date.');
  else if (m.date > today) errors.push('The date cannot be in the future.');
  if (!item.active) errors.push('This item is switched off. Switch it on to record stock.');
  if (m.type === 'receipt') {
    const p = parseQty(m.unitPrice ?? 0);
    if (p === null || p < 0) errors.push('Enter the price per unit (0 if it was donated).');
  } else if (q !== null && q > 0 && q > item.onHand) {
    errors.push(`Only ${item.onHand} in stock — you cannot take out ${q}.`);
  }
  return { ok: errors.length === 0, errors };
}

/** The item as it stands after a move. */
export function applyMovement(
  item: Pick<StoreItem, 'onHand' | 'lastPrice'>,
  m: { type: MovementType; quantity: number; unitPrice?: number },
): { onHand: number; lastPrice: number } {
  const onHand = round2(item.onHand + signOf(m.type) * m.quantity);
  const lastPrice = m.type === 'receipt' && isNum(m.unitPrice) ? round2(m.unitPrice) : item.lastPrice;
  return { onHand, lastPrice };
}

export const stockValue = (item: Pick<StoreItem, 'onHand' | 'lastPrice'>) => round2(item.onHand * item.lastPrice);

/** out = nothing left; low = at or under the reorder level (or minimum). */
export function stockState(item: Pick<StoreItem, 'onHand' | 'reorderLevel' | 'minLevel'>): StockState {
  if (item.onHand <= 0) return 'out';
  const line = Math.max(item.reorderLevel || 0, item.minLevel || 0);
  return line > 0 && item.onHand <= line ? 'low' : 'ok';
}

export const STATE_LABEL: Record<StockState, string> = { out: 'Out of stock', low: 'Running low', ok: 'In stock' };

export function validateItem(i: { name: unknown; unit: unknown; department: unknown; minLevel?: unknown; reorderLevel?: unknown; maxLevel?: unknown }): MovementCheck {
  const errors: string[] = [];
  if (typeof i.name !== 'string' || i.name.trim().length < 2) errors.push('Give the item a name.');
  if (typeof i.unit !== 'string' || i.unit.trim() === '') errors.push('Say what it is counted in (bags, litres, pieces…).');
  if (typeof i.department !== 'string' || i.department.trim() === '') errors.push('Choose the department.');
  const lv = [i.minLevel, i.reorderLevel, i.maxLevel].map(v => (v === undefined || v === '' ? 0 : parseQty(v)));
  if (lv.some(v => v === null || v < 0)) errors.push('Stock levels must be numbers, zero or more.');
  else {
    const [min, re, max] = lv as number[];
    if (max > 0 && (min > max || re > max)) errors.push('The maximum level cannot be below the minimum or reorder level.');
  }
  return { ok: errors.length === 0, errors };
}

/** Same item typed twice ("Mealie meal" / "MEALIE MEAL ") is one item. */
export const itemKey = (name: string, department: string) =>
  `${department.trim().toLowerCase()}|${name.trim().toLowerCase().replace(/\s+/g, ' ')}`;

export const hasDuplicate = (items: Pick<StoreItem, 'id' | 'name' | 'department'>[], name: string, department: string, exceptId?: string) =>
  items.some(i => i.id !== exceptId && itemKey(i.name, i.department) === itemKey(name, department));

// ───────────────────────── requisitions ─────────────────────────

const NEXT: Record<RequisitionStatus, RequisitionStatus[]> = {
  pending: ['approved', 'rejected', 'cancelled'],
  approved: ['issued', 'cancelled'],
  rejected: [],
  issued: [],
  cancelled: [],
};

export const canMoveTo = (from: RequisitionStatus, to: RequisitionStatus) => NEXT[from]?.includes(to) ?? false;

export function validateRequisition(
  item: Pick<StoreItem, 'onHand' | 'active'> | undefined,
  r: { kind: RequisitionKind; quantity: unknown; purpose: unknown },
): MovementCheck {
  const errors: string[] = [];
  if (!item) errors.push('Choose an item.');
  const q = parseQty(r.quantity);
  if (q === null || q <= 0) errors.push('Enter a quantity greater than zero.');
  if (typeof r.purpose !== 'string' || r.purpose.trim().length < 3) errors.push(r.kind === 'writeoff' ? 'Say why the stock is being written off.' : 'Say what the stock is for.');
  if (item && !item.active) errors.push('This item is switched off.');
  if (item && q !== null && q > item.onHand) errors.push(`Only ${item.onHand} in stock.`);
  return { ok: errors.length === 0, errors };
}

/** REQ-2026-0007 */
export const requisitionNumber = (year: number, seq: number) => `REQ-${year}-${String(seq).padStart(4, '0')}`;

export const STATUS_LABEL: Record<RequisitionStatus, string> = {
  pending: 'Waiting for approval',
  approved: 'Approved — ready to issue',
  rejected: 'Not approved',
  issued: 'Issued',
  cancelled: 'Cancelled',
};

// ───────────────────────── the ledger sheet ─────────────────────────

export interface LedgerRow {
  id: string;
  date: string;
  grv: string;
  lpo: string;
  receipt: number | null;
  issue: number | null;
  balance: number;
  price: number;
  /** Value of a receipt (qty × price), as on the paper sheet. */
  value: number | null;
  note: string;
  type: MovementType;
}

/**
 * Lines in the order they happened (date, then entry time), with the balance
 * worked out from the start — so a sheet always adds up, whatever was stored.
 */
export function buildLedger(movements: StoreMovement[]): { rows: LedgerRow[]; totalReceipts: number; totalIssues: number; closing: number } {
  const ordered = [...movements].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0);
  });
  let bal = 0;
  let r = 0;
  let i = 0;
  const rows = ordered.map<LedgerRow>(m => {
    bal = round2(bal + signOf(m.type) * m.quantity);
    if (m.type === 'receipt') r = round2(r + m.quantity);
    else i = round2(i + m.quantity);
    return {
      id: m.id,
      date: m.date,
      grv: m.grvNumber || m.requisitionNumber || '',
      lpo: m.lpoNumber || '',
      receipt: m.type === 'receipt' ? m.quantity : null,
      issue: m.type === 'receipt' ? null : m.quantity,
      balance: bal,
      price: m.unitPrice,
      value: m.type === 'receipt' ? round2(m.quantity * m.unitPrice) : null,
      note: m.type === 'writeoff' ? `Written off${m.note ? ` — ${m.note}` : ''}` : m.type === 'issue' ? m.issuedTo || m.note || '' : m.supplier || m.note || '',
      type: m.type,
    };
  });
  return { rows, totalReceipts: r, totalIssues: i, closing: bal };
}

/** True when what the item says is on hand differs from the ledger's sum. */
export const ledgerMismatch = (item: Pick<StoreItem, 'onHand'>, closing: number) => round2(item.onHand) !== round2(closing);

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** The ledger as a CSV that opens in Excel. */
export function ledgerCsv(item: Pick<StoreItem, 'name' | 'unit' | 'department'>, rows: LedgerRow[]): string {
  const lines: unknown[][] = [
    ['REPUBLIC OF ZAMBIA — STORES LEDGER SHEET'],
    ['Item', item.name, 'Unit', item.unit, 'Department', item.department],
    [],
    ['DATE', 'GRV OR STORES REQUISITION', 'LPO NUMBER', 'RECEIPT', 'ISSUE', 'BALANCE', 'LATEST (K) ORDER PRICE', 'TOTAL VALUE (K)', 'DETAILS'],
    ...rows.map(r => [ledgerDate(r.date), r.grv, r.lpo, r.receipt, r.issue, r.balance, r.price || '', r.value, r.note]),
  ];
  return lines.map(l => l.map(csvCell).join(',')).join('\r\n');
}

/** Totals for the stock list header. */
export function summarise(items: StoreItem[]) {
  const active = items.filter(i => i.active);
  return {
    count: active.length,
    totalValue: round2(active.reduce((s, i) => s + stockValue(i), 0)),
    low: active.filter(i => stockState(i) === 'low').length,
    out: active.filter(i => stockState(i) === 'out').length,
  };
}
