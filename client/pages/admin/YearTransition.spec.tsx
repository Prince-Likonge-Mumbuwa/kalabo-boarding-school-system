// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('firebase/firestore', async () => await import('../../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { uid: 'ADMIN' } }) }));
vi.mock('@/components/DashboardLayout', () => ({ DashboardLayout: ({ children }: any) => <div>{children}</div> }));
const sms = vi.hoisted(() => ({ calls: [] as any[] }));
vi.mock('@/services/smsService', () => ({ smsService: { sendAnnouncement: async (p: any) => { sms.calls.push(p); return { sent: 1, failedList: [] }; } } }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { uid: 'ADMIN', fullName: 'Head Teacher', userType: 'admin' } }) }));

import { resetStore, getDocData } from '../../test/fakeFirestore';
import YearTransition from './YearTransition';

const learner = (classId: string, studentId: string, fullName: string) => ({
  classId, studentId, fullName, status: 'active', studentIndex: Number(studentId.split('_')[1]), dateOfFirstEntry: '2025-01-10',
});

beforeEach(() => {
  cleanup();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2027-01-08T09:00:00'));
  resetStore({
    classes: {
      F1A: { name: 'Form 1A', type: 'form', level: 1, section: 'A', year: 2026, isActive: true },
      F2A: { name: 'Form 2A', type: 'form', level: 2, section: 'A', year: 2026, isActive: true },
      G12A: { name: 'Grade 12A', type: 'grade', level: 12, section: 'A', year: 2026, isActive: true },
    },
    learners: {
      a: learner('F1A', 'F1A_001', 'Alice Banda'),
      b: learner('F1A', 'F1A_002', 'Ben Chola'),
      d: learner('F2A', 'F2A_001', 'Dora Mwila'),
      i: learner('G12A', 'G12A_001', 'Isaac Zulu'),
    },
  });
});
afterEach(() => vi.useRealTimers());

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><YearTransition /></MemoryRouter>
    </QueryClientProvider>
  );

describe('Year transition page', () => {
  it('walks through the wizard, lets a learner repeat, and runs the transition', async () => {
    renderPage();
    await screen.findByText('Which year is closing?');
    expect((screen.getByLabelText('Closing year') as HTMLInputElement).value).toBe('2026');

    // Classes: Form 2A goes to a Form 3A that will be created; Grade 12 graduates.
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    await screen.findByText('Where does each class go?');
    expect(screen.getByText('will be created')).toBeTruthy();

    // Learners: Ben repeats Form 1.
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Form 1A/ }));
    const benRow = screen.getByText('Ben Chola').closest('tr')!;
    fireEvent.change(within(benRow).getAllByRole('combobox')[0], { target: { value: 'repeat' } });

    // Review.
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    await screen.findByText('Classes in 2027');
    const run = screen.getByRole('button', { name: /Move 4 learners to 2027/ }) as HTMLButtonElement;
    expect(run.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Type 2027 to confirm'), { target: { value: '2027' } });
    expect(run.disabled).toBe(false);
    fireEvent.click(run);

    await screen.findByText(/2027 is ready/);
    expect(getDocData('learners', 'a')).toMatchObject({ classId: 'F2A', studentId: 'F2A_001' });
    expect(getDocData('learners', 'b')).toMatchObject({ classId: 'F1A', studentId: 'F1A_002', academicYear: 2027 });
    expect(getDocData('learners', 'i')).toMatchObject({ status: 'graduated', studentId: 'G12A_001-2026' });
    expect(getDocData('system', 'academicYear')!.currentYear).toBe(2027);
  });

  it('shows history with undo, and graduates under former learners', async () => {
    renderPage();
    await screen.findByText('Which year is closing?');
    fireEvent.click(screen.getByRole('button', { name: /Review & run/ }));
    fireEvent.change(await screen.findByLabelText('Type 2027 to confirm'), { target: { value: '2027' } });
    fireEvent.click(screen.getByRole('button', { name: /Move 4 learners to 2027/ }));
    await screen.findByText(/2027 is ready/);

    fireEvent.click(screen.getByRole('button', { name: /History/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Undo this transition/ }));
    const confirm = await screen.findByRole('button', { name: /^Undo$/ });
    await waitFor(() => expect((confirm as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(confirm);
    await screen.findByText(/Undone: 4 learner\(s\) restored to 2026/);
    expect(getDocData('learners', 'i')).toMatchObject({ status: 'active', studentId: 'G12A_001' });

    fireEvent.click(screen.getByRole('button', { name: /Graduates & leavers/ }));
    await screen.findByText(/No former learners/);
  });

  it('flags a learner who failed six subjects in red, prepares the parent notice, sends the SMS and records consent', async () => {
    sms.calls = [];
    // Ben: six subjects below 40% all year; one passed.
    const results: Record<string, any> = {};
    const subjects: Array<[string, number]> = [['Maths', 20], ['English', 30], ['Biology', 25], ['Chemistry', 35], ['Physics', 15], ['Geography', 38], ['Civics', 60]];
    for (const [name, pct] of subjects) for (const term of ['Term 1', 'Term 2', 'Term 3']) for (const examType of ['week4', 'week8', 'endOfTerm'])
      results[`b_${name}_${term}_${examType}`] = { year: 2026, studentId: 'b', subjectId: name.toLowerCase(), subjectName: name, term, examType, marks: pct, totalMarks: 100, percentage: pct };
    // Alice: five failed subjects is not enough.
    for (const [name, pct] of subjects.slice(0, 5)) results[`a_${name}`] = { year: 2026, studentId: 'a', subjectId: name.toLowerCase(), subjectName: name, term: 'Term 3', examType: 'endOfTerm', marks: pct, totalMarks: 100, percentage: pct };
    resetStore({
      classes: { F1A: { name: 'Form 1A', type: 'form', level: 1, section: 'A', year: 2026, isActive: true }, F2A: { name: 'Form 2A', type: 'form', level: 2, section: 'A', year: 2026, isActive: true } },
      learners: { a: learner('F1A', 'F1A_001', 'Alice Banda'), b: { ...learner('F1A', 'F1A_002', 'Ben Chola'), guardian: 'Mr Chola', guardianPhone: '0977123456' } },
      results,
    });

    renderPage();
    await screen.findByText('Which year is closing?');
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    await screen.findByText('Where does each class go?');
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Check 2026 results/ }));

    const panel = await screen.findByLabelText('Tell parents');
    expect(screen.getByText(/1 learner flagged/)).toBeTruthy();
    expect(screen.getAllByText('Ben Chola')[0].className).toContain('text-red-700');
    expect(screen.queryByText('Alice Banda', { selector: '.text-red-700' })).toBeNull();

    fireEvent.click(within(panel).getByRole('button', { name: /Prepare parent notices \(1\)/ }));
    fireEvent.click(await within(panel).findByRole('button', { name: /Send SMS to 1 parent/ }));
    const dialog = await within(panel).findByRole('dialog', { name: 'Confirm SMS' });
    expect(dialog.textContent).toContain('Ben (Form 1A) failed 6 subjects in 2026');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Send now' }));
    await waitFor(() => expect(sms.calls).toHaveLength(1));
    expect(sms.calls[0].target).toEqual({ type: 'student', studentId: 'b' });
    await within(panel).findByText(/^Sent /);
    expect(within(panel).getByText('Parent to come to the office')).toBeTruthy();

    fireEvent.change(within(panel).getByLabelText("Parent's answer for Ben Chola"), { target: { value: 'agreed' } });
    await waitFor(() => expect(getDocData('repeat_notices', '2026_b')).toMatchObject({ consent: 'agreed', consentVia: 'office', consentByName: 'Head Teacher' }));
    await waitFor(() => expect(within(panel).queryByText('Parent to come to the office')).toBeNull());
  });
});
