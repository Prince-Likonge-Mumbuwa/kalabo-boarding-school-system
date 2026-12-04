// @/types/stores.ts
//
// School stores (the paper "Stores Ledger Sheet", kept in the system).
//
//   staff_roles/{teacherId}__stores-officer   who keeps the stores (admin sets)
//   stores_items/{id}                         one stock item (a ledger sheet)
//   stores_movements/{id}                     one line of the ledger: a receipt,
//                                             an issue or a write-off. Never
//                                             edited or deleted.
//   stores_requisitions/{id}                  a request to take stock out. It
//                                             waits for the Head or Deputy to
//                                             approve; the stores officer then
//                                             issues it.

/** `staff_roles/{teacherId}__stores-officer` */
export const STORES_OFFICER_ROLE = 'stores-officer';

export const STORES_ITEMS = 'stores_items';
export const STORES_MOVEMENTS = 'stores_movements';
export const STORES_REQUISITIONS = 'stores_requisitions';

/** The six ledger books the school already keeps. */
export const STORE_DEPARTMENTS = [
  'Boarding',
  'Maintenance',
  'Administration',
  'OVC Materials',
  'Production Unit',
  'Learning & Teaching',
] as const;
export type StoreDepartment = (typeof STORE_DEPARTMENTS)[number];

export interface StoreItem {
  id: string;
  name: string;
  /** bags, litres, pieces, boxes… */
  unit: string;
  department: string;
  code?: string;
  location?: string;
  /** Stock levels from the ledger header. 0 = not set. */
  maxLevel: number;
  reorderLevel: number;
  minLevel: number;
  /** Kept in step with the ledger by every receipt / issue. */
  onHand: number;
  /** Latest price per unit (K), from the last receipt. */
  lastPrice: number;
  active: boolean;
  createdAt?: Date;
}

export type MovementType = 'receipt' | 'issue' | 'writeoff';

export interface StoreMovement {
  id: string;
  itemId: string;
  itemName: string;
  type: MovementType;
  quantity: number;
  /** Receipts: price per unit (K). Issues: the price at that time. */
  unitPrice: number;
  /** Date of the entry, `YYYY-MM-DD`. */
  date: string;
  /** Balance after this line. */
  balanceAfter: number;
  grvNumber?: string;
  lpoNumber?: string;
  supplier?: string;
  /** Issues: who the stock went to / what for. */
  issuedTo?: string;
  note?: string;
  requisitionId?: string | null;
  /** The printed number of the requisition an issue came from. */
  requisitionNumber?: string | null;
  recordedBy: string;
  recordedByName: string;
  createdAt?: Date;
}

export type RequisitionKind = 'issue' | 'writeoff';
export type RequisitionStatus = 'pending' | 'approved' | 'rejected' | 'issued' | 'cancelled';

export interface StoreRequisition {
  id: string;
  /** Printed number, e.g. REQ-2026-0007. */
  number: string;
  kind: RequisitionKind;
  itemId: string;
  itemName: string;
  unit: string;
  quantity: number;
  /** What the stock is for (an issue) or why it is written off. */
  purpose: string;
  /** Section or department asking. */
  requestedFor: string;
  status: RequisitionStatus;
  requestedBy: string;
  requestedByName: string;
  createdAt?: Date;
  decidedBy?: string | null;
  decidedByName?: string | null;
  decidedAt?: Date | null;
  decisionNote?: string | null;
  issuedBy?: string | null;
  issuedByName?: string | null;
  issuedAt?: Date | null;
  movementId?: string | null;
}
