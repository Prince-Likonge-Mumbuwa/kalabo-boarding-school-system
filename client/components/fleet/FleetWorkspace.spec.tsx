// @vitest-environment jsdom
// The log-book screens, clicked through against an in-memory Firestore:
// the transport officer adds a vehicle, a journey and fuel; the Head voids a wrong line.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('firebase/firestore', async () => await import('../../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {} }));

import { getDocData, resetStore, store } from '../../test/fakeFirestore';
import { FleetWorkspace } from './FleetWorkspace';
import { recordTrip, saveAsset } from '@/services/fleetService';

const officer = { uid: 'TO', name: 'Mr Transport' };
const head = { uid: 'HEAD', name: 'Head Teacher' };
const docs = (col: string) => [...(store.get(col)?.entries() ?? [])].map(([id, d]) => ({ id, ...(d as any) }));

const mount = (role: 'admin' | 'officer', user = officer) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><FleetWorkspace role={role} user={user} /></QueryClientProvider>);
};

beforeEach(() => resetStore({}));
afterEach(cleanup);

describe('the transport officer', () => {
  it('adds the vehicle, then a journey, then fuel', async () => {
    mount('officer');
    expect(await screen.findByText(/No vehicle or genset yet/)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Vehicles & gensets/ }));
    fireEvent.change(screen.getByLabelText(/Name and type/), { target: { value: 'Toyota Hilux, double cab' } });
    fireEvent.change(screen.getByLabelText('GRZ number'), { target: { value: 'GRZ 123 AB' } });
    fireEvent.change(screen.getByLabelText(/Meter reading now/), { target: { value: '1000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add to log book' }));
    await waitFor(() => expect(docs('fleet_assets')).toHaveLength(1));

    fireEvent.click(screen.getByRole('tab', { name: /Log book/ }));
    fireEvent.change(await screen.findByLabelText('Purpose'), { target: { value: 'Collect food' } });
    fireEvent.change(screen.getByLabelText('From'), { target: { value: 'School' } });
    fireEvent.change(screen.getByLabelText('To'), { target: { value: 'Mongu' } });
    fireEvent.change(screen.getByLabelText("Driver's name"), { target: { value: 'Mr Driver' } });
    fireEvent.change(screen.getByLabelText(/Authorising officer/), { target: { value: 'Head Teacher' } });
    fireEvent.change(screen.getByLabelText(/Finish/), { target: { value: '1060' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add journey' }));
    await waitFor(() => expect(docs('fleet_trips')).toHaveLength(1));
    expect(docs('fleet_trips')[0]).toMatchObject({ start: 1000, finish: 1060, distance: 60, driver: 'Mr Driver' });
    expect(await screen.findByText('Collect food')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Fuel/ }));
    fireEvent.change(await screen.findByLabelText('Coupon number'), { target: { value: 'C-100' } });
    fireEvent.change(screen.getByLabelText('Litres received'), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add fuel' }));
    await waitFor(() => expect(docs('fleet_fuel')).toHaveLength(1));
    // the same coupon again is refused, with a message
    fireEvent.change(screen.getByLabelText('Coupon number'), { target: { value: 'C-100' } });
    fireEvent.change(screen.getByLabelText('Litres received'), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add fuel' }));
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringMatching(/already recorded/));
  });

  it('shows a refusal when the meter goes back', async () => {
    const id = await saveAsset({ kind: 'vehicle', name: 'Toyota Hilux', regNo: 'GRZ 1', openingReading: 1000 }, officer);
    await recordTrip({ assetId: id, date: '2026-03-02', purpose: 'Collect food', from: 'A', to: 'B', driver: 'Mr D', authorisedBy: 'Head', start: 1000, finish: 1060 }, officer);
    mount('officer');
    fireEvent.change(await screen.findByLabelText('Purpose'), { target: { value: 'Clinic run' } });
    fireEvent.change(screen.getByLabelText('From'), { target: { value: 'School' } });
    fireEvent.change(screen.getByLabelText('To'), { target: { value: 'Clinic' } });
    fireEvent.change(screen.getByLabelText("Driver's name"), { target: { value: 'Mr D' } });
    fireEvent.change(screen.getByLabelText(/Authorising officer/), { target: { value: 'Head' } });
    fireEvent.change(screen.getByLabelText(/Start/), { target: { value: '1020' } });
    fireEvent.change(screen.getByLabelText(/Finish/), { target: { value: '1030' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add journey' }));
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringMatching(/cannot go back/));
  });
});

describe('the Head', () => {
  it('reads the log, has no entry form, and can void a wrong journey', async () => {
    const id = await saveAsset({ kind: 'vehicle', name: 'Toyota Hilux', regNo: 'GRZ 1', openingReading: 1000 }, officer);
    const t = await recordTrip({ assetId: id, date: '2026-03-02', purpose: 'Collect food', from: 'A', to: 'B', driver: 'Mr D', authorisedBy: 'Head', start: 1000, finish: 1060 }, officer);
    mount('admin', head);
    expect(await screen.findByText('Collect food')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add journey' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Void' }));
    fireEvent.change(screen.getByLabelText('Reason for voiding'), { target: { value: 'Typed the wrong reading' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm void' }));
    await waitFor(() => expect(getDocData('fleet_trips', t)).toMatchObject({ voided: true, voidedBy: 'HEAD' }));
    expect(await screen.findByText(/Void: Typed the wrong reading/)).toBeTruthy();
  });
});
