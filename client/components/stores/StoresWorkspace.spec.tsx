// @vitest-environment jsdom
// The stores screens, clicked through for real against an in-memory Firestore:
// the officer adds an item and receives stock, a teacher asks for some, the
// Head approves, the officer issues — and the ledger agrees at the end.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('firebase/firestore', async () => await import('../../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {} }));

import { getDocData, resetStore, store } from '../../test/fakeFirestore';
import { StoresWorkspace } from './StoresWorkspace';
import { createRequisition, recordReceipt, saveItem } from '@/services/storesService';

const officer = { uid: 'OFF', name: 'Mr Store' };
const head = { uid: 'HEAD', name: 'Head Teacher' };
const teacher = { uid: 'T1', name: 'Ms Teacher' };

const mount = (role: 'admin' | 'officer' | 'requester', user = officer) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><StoresWorkspace role={role} user={user} /></QueryClientProvider>);
};
const dialog = () => within(screen.getByRole('dialog'));
const docs = (col: string) => [...(store.get(col)?.entries() ?? [])].map(([id, d]) => ({ id, ...(d as any) }));

async function seedStock(qty = 20) {
  const id = await saveItem({ name: 'Mealie meal', unit: 'bags', department: 'Boarding', reorderLevel: 5 }, [], officer);
  if (qty) await recordReceipt({ itemId: id, quantity: qty, unitPrice: 300, date: '2026-12-01' }, officer);
  return id;
}

beforeEach(() => resetStore({}));
afterEach(cleanup);

describe('the officer', () => {
  it('adds an item, then receives stock into it', async () => {
    mount('officer');
    expect(await screen.findByText(/No items yet/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Add item/ }));
    fireEvent.change(dialog().getByLabelText('Item name'), { target: { value: 'Cooking oil' } });
    fireEvent.change(dialog().getByLabelText('Counted in'), { target: { value: 'litres' } });
    fireEvent.change(dialog().getByLabelText('Department'), { target: { value: 'Boarding' } });
    fireEvent.click(dialog().getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Cooking oil')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Receive Cooking oil' }));
    fireEvent.change(dialog().getByLabelText(/Quantity/), { target: { value: '40' } });
    fireEvent.change(dialog().getByLabelText(/Price per unit/), { target: { value: '55' } });
    fireEvent.click(dialog().getByRole('button', { name: 'Record receipt' }));
    await waitFor(() => expect(docs('stores_items')[0].onHand).toBe(40));
    expect(docs('stores_movements')).toHaveLength(1);
    expect((await screen.findAllByText('K2,200')).length).toBe(2); // 40 × K55: the row and the stock-value card
  });

  it('shows the error and saves nothing when the quantity is wrong', async () => {
    await seedStock(0);
    mount('officer');
    fireEvent.click(await screen.findByRole('button', { name: 'Receive Mealie meal' }));
    fireEvent.change(dialog().getByLabelText(/Quantity/), { target: { value: '0' } });
    fireEvent.click(dialog().getByRole('button', { name: 'Record receipt' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/quantity greater than zero/);
    expect(docs('stores_movements')).toHaveLength(0);
  });

  it('flags low stock', async () => {
    await seedStock(4); // reorder level is 5
    mount('officer');
    expect(await screen.findByText('Running low')).toBeTruthy();
  });
});

describe('request → approve → issue', () => {
  it('goes through every hand, and the ledger agrees', async () => {
    const id = await seedStock(20);

    // 1. an ordinary teacher asks
    const t = mount('requester', teacher);
    expect(screen.queryByRole('tab', { name: /Stock/ })).toBeNull(); // no stock tab for requesters
    fireEvent.click(await screen.findByRole('button', { name: /New request/ }));
    await waitFor(() => expect(dialog().getByRole('option', { name: /Mealie meal/ })).toBeTruthy());
    fireEvent.change(dialog().getByLabelText('Item'), { target: { value: id } });
    fireEvent.change(dialog().getByLabelText(/Quantity/), { target: { value: '8' } });
    fireEvent.change(dialog().getByLabelText('For (section / class)'), { target: { value: 'Boys hostel' } });
    fireEvent.change(dialog().getByLabelText('What is it for?'), { target: { value: 'Supper' } });
    fireEvent.click(dialog().getByRole('button', { name: 'Send request' }));
    expect(await screen.findByText('REQ-' + new Date().getFullYear() + '-0001')).toBeTruthy();
    expect(screen.getByText('Waiting for approval')).toBeTruthy();
    expect(docs('stores_items')[0].onHand).toBe(20);
    t.unmount();

    // 2. the officer cannot approve, and cannot issue yet
    const o = mount('officer');
    fireEvent.click(await screen.findByRole('tab', { name: /Requests/ }));
    expect(await screen.findByText('Waiting for approval')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Approve/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Issue/ })).toBeNull();
    o.unmount();

    // 3. the Head approves
    const a = mount('admin', head);
    fireEvent.click(await screen.findByRole('tab', { name: /Requests/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Approve REQ/ }));
    await waitFor(() => expect(docs('stores_requisitions')[0].status).toBe('approved'));
    expect(screen.queryByRole('button', { name: /^Issue/ })).toBeNull(); // the Head does not issue
    a.unmount();

    // 4. the officer issues
    mount('officer');
    fireEvent.click(await screen.findByRole('tab', { name: /Requests/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Issue REQ/ }));
    await waitFor(() => expect(docs('stores_requisitions')[0].status).toBe('issued'));
    expect(getDocData('stores_items', id)).toMatchObject({ onHand: 12 });

    // 5. the ledger reads: receipt 20, issue 8, balance 12
    fireEvent.click(screen.getByRole('tab', { name: /Ledger/ }));
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: id } });
    expect(await screen.findByText('Totals')).toBeTruthy();
    const foot = screen.getByText('Totals').closest('tr')!;
    expect(within(foot).getAllByRole('cell').map(c => c.textContent).slice(1, 4)).toEqual(['20', '8', '12']);
    expect(screen.queryByRole('alert')).toBeNull(); // no mismatch warning
  });

  it('the Head can turn a request down, but must give a reason', async () => {
    const id = await seedStock(20);
    await createRequisition({ itemId: id, quantity: 5, purpose: 'Party' }, teacher);
    mount('admin', head);
    fireEvent.click(await screen.findByRole('tab', { name: /Requests/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Turn down REQ/ }));
    fireEvent.click(dialog().getByRole('button', { name: 'Turn down' }));
    expect((await dialog().findByRole('alert')).textContent).toMatch(/Say why/);
    fireEvent.change(dialog().getByLabelText('Reason'), { target: { value: 'Not for school use' } });
    fireEvent.click(dialog().getByRole('button', { name: 'Turn down' }));
    await waitFor(() => expect(docs('stores_requisitions')[0].status).toBe('rejected'));
    // turned-down requests leave the “waiting” list; they stay under “All requests”
    fireEvent.change(screen.getByLabelText('Show'), { target: { value: 'all' } });
    expect(await screen.findByText(/Not for school use/)).toBeTruthy();
  });

  it('a requester sees only their own requests', async () => {
    const id = await seedStock(20);
    await createRequisition({ itemId: id, quantity: 1, purpose: 'Mine one' }, teacher);
    await createRequisition({ itemId: id, quantity: 1, purpose: 'Theirs one' }, { uid: 'T2', name: 'Other Teacher' });
    mount('requester', teacher);
    expect(await screen.findByText('Mine one')).toBeTruthy();
    expect(screen.queryByText('Theirs one')).toBeNull();
  });

  it('a requester can cancel their waiting request', async () => {
    const id = await seedStock(20);
    await createRequisition({ itemId: id, quantity: 1, purpose: 'Changed my mind' }, teacher);
    mount('requester', teacher);
    fireEvent.click(await screen.findByRole('button', { name: /Cancel REQ/ }));
    await waitFor(() => expect(docs('stores_requisitions')[0].status).toBe('cancelled'));
  });
});

describe('the ledger sheet', () => {
  it('warns when an item disagrees with its own ledger', async () => {
    const id = await seedStock(20);
    store.get('stores_items')!.get(id)!.onHand = 25; // someone changed it behind the app's back
    mount('admin', head);
    fireEvent.click(await screen.findByRole('tab', { name: /Ledger/ }));
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: id } });
    expect((await screen.findByRole('alert')).textContent).toMatch(/adds up to 20 but the item says 25/);
  });
});
