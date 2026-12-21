// @vitest-environment jsdom
// A class list: mark boarders and day scholars; a new boarder gets the hostel
// of their sex with the most free beds; saving writes the learners.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('firebase/firestore', async () => await import('../../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { uid: 'T1' } }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { resetStore, getDocData } from '../../test/fakeFirestore';
import { ClassBoardingList } from './ClassBoardingList';

beforeEach(() => {
  cleanup();
  resetStore({
    hostels: {
      K: { name: 'Kafue', gender: 'male', beds: 2, isActive: true },
      L: { name: 'Luena', gender: 'male', beds: 1, isActive: true },
      Z: { name: 'Zambezi', gender: 'female', beds: 1, isActive: true },
    },
    learners: {
      a: { fullName: 'Ana Banda', gender: 'female', classId: 'C1', status: 'active' },
      b: { fullName: 'Ben Phiri', gender: 'male', classId: 'C1', status: 'active' },
      c: { fullName: 'Chola Mwale', gender: 'male', classId: 'C1', status: 'active', boarding: 'boarder', hostelId: 'K', hostelName: 'Kafue' },
      d: { fullName: 'Other Class', gender: 'male', classId: 'C2', status: 'active' },
    },
  });
});

const renderIt = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ClassBoardingList classId="C1" />
    </QueryClientProvider>
  );

describe('ClassBoardingList', () => {
  it('marks boarders (with the emptiest hostel of their sex) and day scholars, then saves', async () => {
    renderIt();
    await screen.findByText('Ana Banda');
    expect(screen.queryByText('Other Class')).toBeNull();
    expect(screen.getByText(/1 boarders · 0 day scholars · 2 not set/)).toBeTruthy();

    // Ben: boarder → Kafue has 1 free, Luena 1 free → Kafue (name order)
    fireEvent.click(screen.getAllByRole('button', { name: 'Boarder' })[1]);
    expect((screen.getByLabelText('Hostel for Ben Phiri') as HTMLSelectElement).value).toBe('K');
    // Ana: day scholar
    fireEvent.click(screen.getAllByRole('button', { name: 'Day' })[0]);

    fireEvent.click(screen.getByRole('button', { name: /Save 2 changes/ }));
    await waitFor(() => expect(getDocData('learners', 'b')).toMatchObject({ boarding: 'boarder', hostelId: 'K', hostelName: 'Kafue' }));
    expect(getDocData('learners', 'a')).toMatchObject({ boarding: 'day', hostelId: null });
    expect(getDocData('learners', 'c')!.hostelId).toBe('K'); // unchanged
  });
});
