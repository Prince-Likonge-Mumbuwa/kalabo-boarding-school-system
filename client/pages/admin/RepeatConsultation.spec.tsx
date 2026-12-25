// @vitest-environment jsdom
// The repeat consultation, start to finish: wait for Term 3 to be published,
// flag, SMS, record answers and outcomes, conclude, reopen.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('firebase/firestore', async () => await import('../../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { uid: 'ADMIN' } }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/components/DashboardLayout', () => ({ DashboardLayout: ({ children }: any) => <div>{children}</div> }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { uid: 'ADMIN', fullName: 'Head Teacher', userType: 'admin' } }) }));
const pub = vi.hoisted(() => ({ released: false }));
vi.mock('@/services/resultsPublication', () => ({ isTermReleased: async () => pub.released }));
const flag = (n: number) => ({ subjectsWritten: 9, shouldRepeat: true, failed: Array.from({ length: n }, (_, k) => ({ subjectId: `s${k}`, subjectName: `Subject ${k}`, average: 20 + k, tests: 9 })) });
vi.mock('@/services/repeatFlagsLoader', () => ({ loadRepeatFlags: async () => new Map([['b', { learnerId: 'b', ...flag(6) }], ['c', { learnerId: 'c', ...flag(7) }]]) }));
const sms = vi.hoisted(() => ({ calls: [] as any[] }));
vi.mock('@/services/smsService', () => ({ smsService: { sendAnnouncement: async (p: any) => { sms.calls.push(p); return { sent: 1, failedList: [] }; } } }));

import { resetStore, getDocData } from '../../test/fakeFirestore';
import RepeatConsultation from './RepeatConsultation';

beforeEach(() => {
  cleanup();
  sms.calls = [];
  pub.released = false;
  resetStore({
    system: { academicYear: { currentYear: 2026 } },
    classes: { F1A: { name: 'Form 1A' }, F2A: { name: 'Form 2A' } },
    learners: {
      b: { fullName: 'Ben Chola', classId: 'F1A', status: 'active', guardian: 'Mr Chola', guardianPhone: '0977123456' },
      c: { fullName: 'Chipo Daka', classId: 'F2A', status: 'active', guardian: 'Mrs Daka', guardianPhone: '0977000002' },
    },
  });
});

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><RepeatConsultation /></MemoryRouter>
    </QueryClientProvider>
  );

describe('Repeat consultation page', () => {
  it('waits for the Term 3 results to be published', async () => {
    renderPage();
    expect(await screen.findByText(/This starts once the/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /start the consultation/ })).toBeNull();
  });

  it('flags, SMSes, records outcomes and concludes; reopens', async () => {
    pub.released = true;
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Check 2026 results and start the consultation' }));

    const learners = await screen.findByLabelText('Flagged learners');
    await within(learners).findByText('Ben Chola');
    expect(within(learners).getByText('Ben Chola').className).toContain('text-red-700');
    expect(within(learners).getAllByText(/Subject 0 20%, Subject 1 21%/)).toHaveLength(2);
    expect(getDocData('repeat_consultations', '2026')).toMatchObject({ status: 'open', startedByName: 'Head Teacher' });

    // SMS both parents.
    const tell = screen.getByLabelText('Tell parents');
    fireEvent.click(within(tell).getByRole('button', { name: /Send SMS to 2 parents/ }));
    const dialog = await within(tell).findByRole('dialog', { name: 'Confirm SMS' });
    expect(dialog.textContent).toContain('Ben (Form 1A) failed 6 subjects in 2026');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Send now' }));
    await waitFor(() => expect(sms.calls).toHaveLength(2));
    expect(await within(learners).findAllByText(/^Sent /)).toHaveLength(2);

    // Cannot conclude with learners open.
    const conclude = screen.getByRole('button', { name: /Conclude consultation/ }) as HTMLButtonElement;
    expect(conclude.disabled).toBe(true);
    expect(screen.getByText('2 learners have no outcome yet.')).toBeTruthy();

    // Ben's parent signed; Chipo's parent will transfer her, with a note.
    fireEvent.change(within(learners).getByLabelText('Outcome for Ben Chola'), { target: { value: 'repeat' } });
    await waitFor(() => expect(getDocData('repeat_notices', '2026_b')).toMatchObject({ outcome: 'repeat', consent: 'agreed', consentVia: 'office' }));
    fireEvent.change(within(learners).getByLabelText('Outcome for Chipo Daka'), { target: { value: 'transfer' } });
    await waitFor(() => expect(getDocData('repeat_notices', '2026_c')!.outcome).toBe('transfer'));
    const addNote = await within(learners).findAllByRole('button', { name: 'Add note' });
    fireEvent.click(addNote[addNote.length - 1]);
    fireEvent.change(within(learners).getByLabelText('Note for Chipo Daka'), { target: { value: 'Moving to Mongu' } });
    fireEvent.click(within(learners).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(getDocData('repeat_notices', '2026_c')).toMatchObject({ outcome: 'transfer', note: 'Moving to Mongu' }));

    await waitFor(() => expect((screen.getByRole('button', { name: /Conclude consultation/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /Conclude consultation/ }));
    await screen.findByRole('link', { name: 'Go to Year Transition' });
    expect(getDocData('repeat_consultations', '2026')).toMatchObject({ status: 'concluded', concludedByName: 'Head Teacher' });
    expect((within(learners).getByLabelText('Outcome for Ben Chola') as HTMLSelectElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /Reopen to make changes/ }));
    await screen.findByRole('button', { name: /Conclude consultation/ });
    expect(getDocData('repeat_consultations', '2026')!.status).toBe('open');
  });
});
