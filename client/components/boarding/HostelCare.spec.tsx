// @vitest-environment jsdom
// A tutor walks the hostel: starts a bed check (the boarder on exeat already
// Excused), marks the rest, finishes, and follows up the absent boarder.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('firebase/firestore', async () => await import('../../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { uid: 'T1' } }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/services/smsService', () => ({ smsService: { sendAnnouncement: vi.fn() } }));

import { resetStore, store } from '../../test/fakeFirestore';
import { HostelCare } from './HostelCare';

const hostel = { id: 'K', name: 'Kafue', gender: 'male' as const, beds: 10, isActive: true, tutorTeacherId: 'T1' };

beforeEach(() => {
  cleanup();
  resetStore({
    hostels: { K: { name: 'Kafue', gender: 'male', beds: 10, isActive: true, tutorTeacherId: 'T1' } },
    learners: {
      a: { fullName: 'Abel Banda', gender: 'male', boarding: 'boarder', hostelId: 'K', status: 'active', bedNumber: '1', allergies: ['Peanuts'] },
      b: { fullName: 'Ben Phiri', gender: 'male', boarding: 'boarder', hostelId: 'K', status: 'active', bedNumber: '2' },
      c: { fullName: 'Chola Mwale', gender: 'male', boarding: 'boarder', hostelId: 'K', status: 'active', bedNumber: '3' },
    },
  });
  store.set('hostels/K/leave', new Map([['L1', { learnerId: 'c', learnerName: 'Chola Mwale', hostelId: 'K', kind: 'exeat', from: '2020-01-01T08:00', until: '2999-01-01T08:00', reason: 'Funeral', byName: 'Mr Tutor', returnedAt: null }]]));
});

const renderIt = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <HostelCare hostel={hostel} actor={{ uid: 'T1', name: 'Mr Tutor', role: 'Hostel tutor' }} />
    </QueryClientProvider>
  );

describe('HostelCare', () => {
  it('lists boarders with health notes and who is away', async () => {
    renderIt();
    expect(await screen.findByText('Abel Banda')).toBeTruthy();
    expect(screen.getByText(/Allergy: Peanuts/)).toBeTruthy();
    expect(await screen.findByText('On exeat')).toBeTruthy();
  });

  it('runs a bed check from start to follow-up', async () => {
    renderIt();
    await screen.findByText('Abel Banda');
    fireEvent.click(screen.getByRole('tab', { name: /Bed checks/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Start bed check now/ }));

    const abel = await screen.findByRole('group', { name: 'Bed check for Abel Banda' });
    expect(screen.getByRole('group', { name: 'Bed check for Chola Mwale' }).querySelector('[aria-pressed="true"]')?.textContent).toBe('Excused');
    expect(screen.getByRole('button', { name: /Finish \(2 still to mark\)/ })).toBeTruthy();
    fireEvent.click(within(abel).getByRole('button', { name: 'In bed' }));
    fireEvent.click(within(screen.getByRole('group', { name: 'Bed check for Ben Phiri' })).getByRole('button', { name: 'Absent' }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish bed check' }));

    // History: 1 absent, not found yet; follow up.
    const past = (await screen.findByText(/by Mr Tutor \(Hostel tutor\)/)).closest('button')!;
    fireEvent.click(past);
    fireEvent.change(await screen.findByLabelText('Follow-up for Ben Phiri'), { target: { value: 'Found in the library' } });
    fireEvent.click(screen.getByRole('button', { name: 'Found' }));
    await waitFor(() => {
      const check = [...store.get('hostels/K/bed_checks')!.values()][0] as any;
      expect(check.status).toBe('done');
      expect(check.entries.b).toEqual({ status: 'absent', followUp: 'Found in the library', found: true });
      expect(check.entries.a).toEqual({ status: 'in' });
    });
  });
});
