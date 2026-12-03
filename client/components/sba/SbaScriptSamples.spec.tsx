// @vitest-environment jsdom
// SBA entry → sample learner scripts of the active task (kept in the eFile).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';

const h = vi.hoisted(() => ({
  configured: true,
  session: { data: { hasAccess: true } as any },
  scans: [] as any[],
  efileMeta: vi.fn(),
  efileDeleteScan: vi.fn(async (_id: string) => {}),
  dialog: vi.fn(),
}));

vi.mock('@/services/aiApi', () => ({
  get aiConfigured() { return h.configured; },
  teacherAi: { efileMeta: (...a: any[]) => h.efileMeta(...a), efileDeleteScan: (id: string) => h.efileDeleteScan(id) },
}));
vi.mock('@/hooks/useAiSession', () => ({ useAiSession: () => h.session }));
vi.mock('@/components/ai/ScanCapture', () => ({
  ScanThumb: ({ alt }: any) => <img alt={alt} />,
  ScanDialog: (p: any) => { h.dialog(p); return <div role="dialog">scan dialog</div>; },
}));

import { SbaScriptSamples } from './SbaScriptSamples';
import { sbaScriptTitle } from '@/services/sbaScripts';

const task = { subjectName: 'Physics', className: 'Grade 12A', formLabel: 'Form 3', taskNumber: 2, examYear: 2026 };
const title = sbaScriptTitle(task);
const marks = [
  { learner: 'Mary Phiri', mark: 18 }, { learner: 'John Banda', mark: 11 }, { learner: 'Ann Zulu', mark: 4 }, { learner: 'Absent One', mark: -1 },
];
const scan = (over: any) => ({ id: 's1', section: 'scriptSamples', title, slot: 'highest', learner: 'Mary Phiri', mark: 18, outOf: 20, pages: 2, createdAt: '2026-12-01', ...over });

const lastDialogProps = () => h.dialog.mock.calls[h.dialog.mock.calls.length - 1][0];

const mount = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const ui = render(
    <QueryClientProvider client={client}><MemoryRouter><SbaScriptSamples task={task} outOf={20} marks={marks} /></MemoryRouter></QueryClientProvider>
  );
  return { client, ...ui };
};

beforeEach(() => {
  h.configured = true;
  h.session = { data: { hasAccess: true } };
  h.scans = [];
  h.efileMeta.mockReset();
  h.efileMeta.mockImplementation(async () => ({ profile: {}, entries: [], scans: h.scans }));
  h.efileDeleteScan.mockClear();
  h.dialog.mockClear();
});
afterEach(cleanup);

describe('SBA sample learner scripts', () => {
  it('shows the three slots with the learners suggested from the marks', async () => {
    mount();
    await screen.findByRole('region', { name: 'Sample learner scripts' });
    expect(screen.getAllByText('Scan script')).toHaveLength(3);
    expect(screen.getByText('From the marks: Mary Phiri (18/20)')).toBeTruthy();
    expect(screen.getByText('From the marks: Ann Zulu (4/20)')).toBeTruthy();
    expect(screen.getByText('From the marks: John Banda (11/20)')).toBeTruthy();
  });

  it('is not shown without the AI server, or without access to the AI tools, or while that is unknown', () => {
    h.configured = false;
    const a = mount();
    expect(a.container.innerHTML).toBe('');
    a.unmount();

    h.configured = true;
    h.session = { data: { hasAccess: false } };
    const b = mount();
    expect(b.container.innerHTML).toBe('');
    b.unmount();

    h.session = { data: undefined };
    const c = mount();
    expect(c.container.innerHTML).toBe('');
    expect(h.efileMeta).not.toHaveBeenCalled();
  });

  it('opens the same scanner as the eFile, for this SBA task and the chosen slot', async () => {
    mount();
    await screen.findByRole('region', { name: 'Sample learner scripts' });
    fireEvent.click(screen.getAllByText('Scan script')[1].closest('button')!); // Average
    await screen.findByRole('dialog');
    const props = lastDialogProps();
    expect(props.kind).toBe('script');
    expect(props.initial).toEqual({ assessment: title, slot: 'average' });
    expect(props.assessments).toHaveLength(1);
    expect(props.assessments[0]).toMatchObject({ title, outOf: 20 });
    expect(props.assessments[0].suggest.highest).toMatchObject({ learner: 'Mary Phiri' });
  });

  it("shows this task's saved scripts only, not another task's or an assessment's", async () => {
    h.scans = [
      scan({ id: 'a', slot: 'highest', learner: 'Mary Phiri' }),
      scan({ id: 'b', title: sbaScriptTitle({ ...task, taskNumber: 3 }), slot: 'lowest', learner: 'Other Task' }),
      scan({ id: 'c', title: 'Week 4 test', assessmentId: 'doc1', slot: 'average', learner: 'Assessment Learner' }),
    ];
    mount();
    await screen.findByAltText('Highest mark: Mary Phiri');
    expect(screen.queryByText('Other Task')).toBeNull();
    expect(screen.queryByText('Assessment Learner')).toBeNull();
    expect(screen.getAllByText('Scan script')).toHaveLength(2);
    expect(screen.getByText('18 / 20 · 2 pages')).toBeTruthy();
  });

  it('replacing a saved script opens the scanner on that slot', async () => {
    h.scans = [scan({})];
    mount();
    await screen.findByText('Replace');
    fireEvent.click(screen.getByText('Replace'));
    await screen.findByRole('dialog');
    expect(lastDialogProps().initial).toEqual({ assessment: title, slot: 'highest' });
  });

  it('removing a script asks first, deletes it and takes it off the page', async () => {
    h.scans = [scan({})];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    mount();
    await screen.findByText('Remove');
    fireEvent.click(screen.getByText('Remove'));
    expect(confirm).toHaveBeenCalledWith('Remove the highest mark script of Mary Phiri?');
    expect(h.efileDeleteScan).not.toHaveBeenCalled(); // said no
    fireEvent.click(screen.getByText('Remove'));
    await waitFor(() => expect(h.efileDeleteScan).toHaveBeenCalledWith('s1'));
    await waitFor(() => expect(screen.queryByAltText('Highest mark: Mary Phiri')).toBeNull());
    expect(screen.getAllByText('Scan script')).toHaveLength(3);
  });

  it('if the saved scripts cannot be loaded it says so, and scanning still works', async () => {
    h.efileMeta.mockRejectedValue(new Error('down'));
    mount();
    await screen.findByText(/could not be loaded/);
    expect(screen.getAllByText('Scan script')).toHaveLength(3);
  });

  it('links to the eFile section', async () => {
    mount();
    const link = await screen.findByRole('link', { name: /Open in eFile/ });
    expect(link.getAttribute('href')).toBe('/dashboard/teacher/ai/efile?section=scriptSamples');
  });
});
