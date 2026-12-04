// @/services/storesService.ts
//
// School stores on Firestore. The rules of the arithmetic live in
// storesPlan.ts; this file reads and writes.
//
//   staff_roles/{teacherId}__stores-officer   who keeps the stores (admin sets)
//   stores_items/{id}                         a stock item, with its balance
//   stores_movements/{id}                     ledger lines (append-only)
//   stores_requisitions/{id}                  requests to take stock out
//   stores_counters/{year}                    { seq } — numbers the requisitions
//
// Every change to a balance happens in ONE transaction that also writes the
// ledger line, so the balance and the ledger cannot disagree, and two people
// working at once take turns.
//
// Taking stock out
// ────────────────
//   anyone  → createRequisition        status pending
//   admin   → decideRequisition        approved | rejected   (Head or Deputy)
//   officer → issueRequisition         issued (stock leaves, ledger line written)
// An issue cannot happen without an approved requisition.

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
} from '@/lib/auditedFirestore';
import { db } from '@/lib/firebase';
import {
  STORES_ITEMS,
  STORES_MOVEMENTS,
  STORES_OFFICER_ROLE,
  STORES_REQUISITIONS,
  type RequisitionKind,
  type StoreItem,
  type StoreMovement,
  type StoreRequisition,
} from '@/types/stores';
import {
  applyMovement,
  canMoveTo,
  hasDuplicate,
  parseQty,
  requisitionNumber,
  round2,
  todayIso,
  validateItem,
  validateMovement,
  validateRequisition,
} from './storesPlan';

const STAFF_ROLES = 'staff_roles';
export const STORES_COUNTERS = 'stores_counters';

export type Actor = { uid: string; name: string };

const toDate = (v: any): Date | undefined =>
  !v ? undefined : v instanceof Date ? v : typeof v.toDate === 'function' ? v.toDate() : typeof v === 'string' ? new Date(v) : v.seconds ? new Date(v.seconds * 1000) : undefined;

/** Firestore refuses undefined values. */
const clean = <T extends Record<string, any>>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

const fail = (errors: string[]): never => {
  throw new Error(errors[0] || 'Could not save.');
};

// ==================== THE ROLE ====================

export interface StoresRole {
  id: string;
  teacherId: string;
  teacherName: string;
  teacherEmail?: string;
  status: 'active' | 'ended';
  startDate?: Date;
  endDate?: Date | null;
}

export const storesRoleDocId = (teacherId: string) => `${teacherId}__${STORES_OFFICER_ROLE}`;

export async function listStoresOfficers(): Promise<StoresRole[]> {
  const snap = await getDocs(query(collection(db, STAFF_ROLES), where('role', '==', STORES_OFFICER_ROLE)));
  return snap.docs
    .map(d => {
      const x = d.data();
      return {
        id: d.id,
        teacherId: x.teacherId,
        teacherName: x.teacherName || '',
        teacherEmail: x.teacherEmail ?? undefined,
        status: x.status === 'active' ? 'active' : 'ended',
        startDate: toDate(x.startDate),
        endDate: toDate(x.endDate) ?? null,
      } as StoresRole;
    })
    .sort((a, b) => (a.status === b.status ? a.teacherName.localeCompare(b.teacherName) : a.status === 'active' ? -1 : 1));
}

export async function isStoresOfficer(teacherId: string | undefined | null): Promise<boolean> {
  if (!teacherId) return false;
  try {
    const snap = await getDoc(doc(db, STAFF_ROLES, storesRoleDocId(teacherId)));
    return snap.exists() && snap.data()?.status === 'active';
  } catch {
    return false;
  }
}

export async function assignStoresOfficer(teacher: { id: string; name: string; email?: string }, by: Actor): Promise<void> {
  const ref = doc(db, STAFF_ROLES, storesRoleDocId(teacher.id));
  const snap = await getDoc(ref);
  const history = (snap.exists() ? snap.data()?.history : null) ?? [];
  await setDoc(ref, {
    teacherId: teacher.id,
    teacherName: teacher.name,
    teacherEmail: teacher.email ?? null,
    role: STORES_OFFICER_ROLE,
    status: 'active',
    startDate: new Date(),
    endDate: null,
    assignedBy: by.uid,
    assignedByName: by.name,
    history: [...history, { action: 'assigned', at: new Date().toISOString(), byName: by.name }],
    updatedAt: serverTimestamp(),
  });
}

export async function endStoresOfficer(teacherId: string, by: Actor): Promise<void> {
  const ref = doc(db, STAFF_ROLES, storesRoleDocId(teacherId));
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const history = snap.data()?.history ?? [];
  await updateDoc(ref, {
    status: 'ended',
    endDate: new Date(),
    history: [...history, { action: 'ended', at: new Date().toISOString(), byName: by.name }],
    updatedAt: serverTimestamp(),
  });
}

// ==================== ITEMS ====================

export function mapItem(id: string, d: DocumentData): StoreItem {
  return {
    id,
    name: d.name || '',
    unit: d.unit || '',
    department: d.department || '',
    code: d.code || undefined,
    location: d.location || undefined,
    maxLevel: Number(d.maxLevel) || 0,
    reorderLevel: Number(d.reorderLevel) || 0,
    minLevel: Number(d.minLevel) || 0,
    onHand: Number(d.onHand) || 0,
    lastPrice: Number(d.lastPrice) || 0,
    active: d.active !== false,
    createdAt: toDate(d.createdAt),
  };
}

export async function listItems(): Promise<StoreItem[]> {
  const snap = await getDocs(collection(db, STORES_ITEMS));
  return snap.docs
    .map(d => mapItem(d.id, d.data()))
    .sort((a, b) => a.department.localeCompare(b.department) || a.name.localeCompare(b.name));
}

export interface ItemInput {
  name: string;
  unit: string;
  department: string;
  code?: string;
  location?: string;
  minLevel?: number | string;
  reorderLevel?: number | string;
  maxLevel?: number | string;
}

/** Create an item (balance starts at 0 — stock comes in as a receipt) or edit one. */
export async function saveItem(input: ItemInput, existing: StoreItem[], by: Actor, id?: string): Promise<string> {
  const v = validateItem(input);
  if (!v.ok) fail(v.errors);
  if (hasDuplicate(existing, input.name, input.department, id)) fail([`"${input.name.trim()}" is already in ${input.department}.`]);
  const fields = clean({
    name: input.name.trim(),
    unit: input.unit.trim(),
    department: input.department.trim(),
    code: input.code?.trim() || null,
    location: input.location?.trim() || null,
    minLevel: parseQty(input.minLevel ?? 0) ?? 0,
    reorderLevel: parseQty(input.reorderLevel ?? 0) ?? 0,
    maxLevel: parseQty(input.maxLevel ?? 0) ?? 0,
  });
  if (id) {
    await updateDoc(doc(db, STORES_ITEMS, id), { ...fields, updatedAt: serverTimestamp(), updatedBy: by.uid });
    return id;
  }
  const ref = doc(collection(db, STORES_ITEMS));
  await setDoc(ref, { ...fields, onHand: 0, lastPrice: 0, active: true, createdAt: serverTimestamp(), createdBy: by.uid, createdByName: by.name });
  return ref.id;
}

export async function setItemActive(id: string, active: boolean, by: Actor): Promise<void> {
  await updateDoc(doc(db, STORES_ITEMS, id), { active, updatedAt: serverTimestamp(), updatedBy: by.uid });
}

// ==================== LEDGER ====================

function mapMovement(id: string, d: DocumentData): StoreMovement {
  return {
    id,
    itemId: d.itemId,
    itemName: d.itemName || '',
    type: d.type,
    quantity: Number(d.quantity) || 0,
    unitPrice: Number(d.unitPrice) || 0,
    date: d.date || '',
    balanceAfter: Number(d.balanceAfter) || 0,
    grvNumber: d.grvNumber || undefined,
    lpoNumber: d.lpoNumber || undefined,
    supplier: d.supplier || undefined,
    issuedTo: d.issuedTo || undefined,
    note: d.note || undefined,
    requisitionId: d.requisitionId ?? null,
    requisitionNumber: d.requisitionNumber ?? null,
    recordedBy: d.recordedBy || '',
    recordedByName: d.recordedByName || '',
    createdAt: toDate(d.createdAt),
  };
}

export async function listMovements(itemId: string): Promise<StoreMovement[]> {
  const snap = await getDocs(query(collection(db, STORES_MOVEMENTS), where('itemId', '==', itemId)));
  return snap.docs.map(d => mapMovement(d.id, d.data()));
}

export interface ReceiptInput {
  itemId: string;
  quantity: number | string;
  unitPrice: number | string;
  date: string;
  grvNumber?: string;
  lpoNumber?: string;
  supplier?: string;
  note?: string;
}

/** Goods received: the officer records them straight away. */
export async function recordReceipt(input: ReceiptInput, by: Actor): Promise<void> {
  await runTransaction(db, async (tx: any) => {
    const itemRef = doc(db, STORES_ITEMS, input.itemId);
    const snap = await tx.get(itemRef);
    if (!snap.exists()) fail(['That item no longer exists.']);
    const item = mapItem(snap.id, snap.data());
    const v = validateMovement(item, { type: 'receipt', quantity: input.quantity, unitPrice: input.unitPrice, date: input.date });
    if (!v.ok) fail(v.errors);
    const quantity = parseQty(input.quantity)!;
    const unitPrice = parseQty(input.unitPrice ?? 0) ?? 0;
    const next = applyMovement(item, { type: 'receipt', quantity, unitPrice });
    tx.set(
      doc(collection(db, STORES_MOVEMENTS)),
      clean({
        itemId: item.id,
        itemName: item.name,
        type: 'receipt',
        quantity,
        unitPrice,
        date: input.date,
        balanceAfter: next.onHand,
        grvNumber: input.grvNumber?.trim() || null,
        lpoNumber: input.lpoNumber?.trim() || null,
        supplier: input.supplier?.trim() || null,
        note: input.note?.trim() || null,
        requisitionId: null,
        recordedBy: by.uid,
        recordedByName: by.name,
        createdAt: serverTimestamp(),
      }),
    );
    tx.update(itemRef, { onHand: next.onHand, lastPrice: next.lastPrice, updatedAt: serverTimestamp() });
  });
}

// ==================== REQUISITIONS ====================

export function mapRequisition(id: string, d: DocumentData): StoreRequisition {
  return {
    id,
    number: d.number || '',
    kind: d.kind === 'writeoff' ? 'writeoff' : 'issue',
    itemId: d.itemId,
    itemName: d.itemName || '',
    unit: d.unit || '',
    quantity: Number(d.quantity) || 0,
    purpose: d.purpose || '',
    requestedFor: d.requestedFor || '',
    status: d.status,
    requestedBy: d.requestedBy || '',
    requestedByName: d.requestedByName || '',
    createdAt: toDate(d.createdAt),
    decidedBy: d.decidedBy ?? null,
    decidedByName: d.decidedByName ?? null,
    decidedAt: toDate(d.decidedAt) ?? null,
    decisionNote: d.decisionNote ?? null,
    issuedBy: d.issuedBy ?? null,
    issuedByName: d.issuedByName ?? null,
    issuedAt: toDate(d.issuedAt) ?? null,
    movementId: d.movementId ?? null,
  };
}

const newestFirst = (a: StoreRequisition, b: StoreRequisition) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0);

/** Admin and the stores officer see every request. */
export async function listAllRequisitions(): Promise<StoreRequisition[]> {
  const snap = await getDocs(collection(db, STORES_REQUISITIONS));
  return snap.docs.map(d => mapRequisition(d.id, d.data())).sort(newestFirst);
}

/** Everyone else sees their own. */
export async function listMyRequisitions(uid: string): Promise<StoreRequisition[]> {
  const snap = await getDocs(query(collection(db, STORES_REQUISITIONS), where('requestedBy', '==', uid)));
  return snap.docs.map(d => mapRequisition(d.id, d.data())).sort(newestFirst);
}

export interface RequisitionInput {
  itemId: string;
  kind?: RequisitionKind;
  quantity: number | string;
  purpose: string;
  requestedFor?: string;
}

/** Ask for stock. Takes the next number in the year, in a transaction. */
export async function createRequisition(input: RequisitionInput, by: Actor, year = new Date().getFullYear()): Promise<string> {
  const kind: RequisitionKind = input.kind ?? 'issue';
  return runTransaction(db, async (tx: any) => {
    const itemSnap = await tx.get(doc(db, STORES_ITEMS, input.itemId));
    const item = itemSnap.exists() ? mapItem(itemSnap.id, itemSnap.data()) : undefined;
    const v = validateRequisition(item, { kind, quantity: input.quantity, purpose: input.purpose });
    if (!v.ok || !item) fail(v.errors);
    const counterRef = doc(db, STORES_COUNTERS, String(year));
    const counter = await tx.get(counterRef);
    const seq = (counter.exists() ? Number(counter.data()?.seq) || 0 : 0) + 1;
    if (counter.exists()) tx.update(counterRef, { seq });
    else tx.set(counterRef, { seq });
    const ref = doc(collection(db, STORES_REQUISITIONS));
    tx.set(ref, {
      number: requisitionNumber(year, seq),
      kind,
      itemId: item!.id,
      itemName: item!.name,
      unit: item!.unit,
      quantity: parseQty(input.quantity)!,
      purpose: input.purpose.trim(),
      requestedFor: input.requestedFor?.trim() || item!.department,
      status: 'pending',
      requestedBy: by.uid,
      requestedByName: by.name,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  });
}

async function moveRequisition(id: string, to: 'approved' | 'rejected' | 'cancelled', by: Actor, note?: string): Promise<void> {
  await runTransaction(db, async (tx: any) => {
    const ref = doc(db, STORES_REQUISITIONS, id);
    const snap = await tx.get(ref);
    if (!snap.exists()) fail(['That request no longer exists.']);
    const r = mapRequisition(snap.id, snap.data());
    if (!canMoveTo(r.status, to)) fail([`This request is already ${r.status}.`]);
    if (to === 'rejected' && !(note && note.trim())) fail(['Say why it is not approved.']);
    tx.update(
      ref,
      to === 'cancelled'
        ? { status: to, decisionNote: note?.trim() || null, decidedAt: serverTimestamp() }
        : { status: to, decidedBy: by.uid, decidedByName: by.name, decidedAt: serverTimestamp(), decisionNote: note?.trim() || null },
    );
  });
}

/** Head or Deputy (an admin account) approves or turns down a request. */
export const decideRequisition = (id: string, approve: boolean, by: Actor, note?: string) =>
  moveRequisition(id, approve ? 'approved' : 'rejected', by, note);

export const cancelRequisition = (id: string, by: Actor) => moveRequisition(id, 'cancelled', by);

/** The officer hands over approved stock: the balance and the ledger change together. */
export async function issueRequisition(id: string, by: Actor, issuedTo?: string, date = todayIso()): Promise<void> {
  await runTransaction(db, async (tx: any) => {
    const reqRef = doc(db, STORES_REQUISITIONS, id);
    const reqSnap = await tx.get(reqRef);
    if (!reqSnap.exists()) fail(['That request no longer exists.']);
    const r = mapRequisition(reqSnap.id, reqSnap.data());
    if (!canMoveTo(r.status, 'issued')) fail([r.status === 'issued' ? 'Already issued.' : 'This request has not been approved.']);
    const itemRef = doc(db, STORES_ITEMS, r.itemId);
    const itemSnap = await tx.get(itemRef);
    if (!itemSnap.exists()) fail(['That item no longer exists.']);
    const item = mapItem(itemSnap.id, itemSnap.data());
    const type = r.kind === 'writeoff' ? 'writeoff' : 'issue';
    const v = validateMovement(item, { type, quantity: r.quantity, date });
    if (!v.ok) fail(v.errors);
    const next = applyMovement(item, { type, quantity: r.quantity });
    const mvRef = doc(collection(db, STORES_MOVEMENTS));
    tx.set(
      mvRef,
      clean({
        itemId: item.id,
        itemName: item.name,
        type,
        quantity: round2(r.quantity),
        unitPrice: item.lastPrice,
        date,
        balanceAfter: next.onHand,
        issuedTo: (issuedTo || r.requestedFor || r.requestedByName).trim(),
        note: r.purpose,
        requisitionId: r.id,
        requisitionNumber: r.number,
        recordedBy: by.uid,
        recordedByName: by.name,
        createdAt: serverTimestamp(),
      }),
    );
    tx.update(itemRef, { onHand: next.onHand, updatedAt: serverTimestamp() });
    tx.update(reqRef, { status: 'issued', issuedBy: by.uid, issuedByName: by.name, issuedAt: serverTimestamp(), movementId: mvRef.id });
  });
}
