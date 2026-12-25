// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';

const api = vi.hoisted(() => ({ calls: [] as any[], fail: '' }));
vi.mock('@/services/portalApi', () => ({
  portalApi: {
    repeatNotices: async () => [{ learnerId: 'a', learnerName: 'Ann Phiri', className: 'Grade 9A', year: 2026, subjectsWritten: 8, consent: 'pending', consentVia: null, outcome: null, closed: false,
      failed: [{ subjectName: 'Mathematics', average: 22 }, { subjectName: 'Science', average: 31 }] }],
    repeatConsent: async (...args: any[]) => {
      api.calls.push(args);
      if (api.fail) throw new Error(api.fail);
      return { learnerId: 'a', learnerName: 'Ann Phiri', className: 'Grade 9A', year: 2026, subjectsWritten: 8, consent: args[4], consentVia: 'portal', outcome: args[4] === 'agreed' ? 'repeat' : null, closed: false, failed: [] };
    },
  },
  portalErrorMessage: (e: Error) => e.message,
}));

import { PortalRepeatNotices, statusText } from './PortalRepeatNotices';

beforeEach(() => { cleanup(); api.calls = []; api.fail = ''; });

describe('Parent Portal repeat notice', () => {
  it('shows the reason, needs the SMS code, and records the answer', async () => {
    render(<PortalRepeatNotices phone="0977000001" />);
    expect(await screen.findByText('Ann Phiri is recommended to repeat Grade 9')).toBeTruthy();
    expect(screen.getByText(/failed 2 of 8 subjects/)).toBeTruthy();
    expect(screen.getByText('Mathematics')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'I do not agree' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/code from the SMS/);
    expect(api.calls).toHaveLength(0);

    api.fail = 'That code is not correct. Please use the code in the SMS from the school.';
    fireEvent.change(screen.getByLabelText('Code from the SMS'), { target: { value: 'wrong1' } });
    fireEvent.click(screen.getByRole('button', { name: 'I agree' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/not correct/);

    api.fail = '';
    fireEvent.click(screen.getByRole('button', { name: 'I do not agree' }));
    await screen.findByText(/You did not agree. Please come to the school admin office/);
    expect(api.calls[api.calls.length - 1]).toEqual(['0977000001', 'a', 2026, 'wrong1', 'refused']);
  });

  it('tells the parent the outcome, and takes no answers once settled or closed', () => {
    const base = { learnerId: 'a', learnerName: 'Ann Phiri', className: 'Grade 9A', year: 2026, subjectsWritten: 8, failed: [], consent: 'refused', consentVia: 'office' } as any;
    expect(statusText({ ...base, outcome: 'transfer', closed: false })).toBe('The school has recorded that Ann will transfer to another school.');
    expect(statusText({ ...base, outcome: 'promote', closed: true })).toBe('After your meeting with the school, Ann will be promoted.');
    expect(statusText({ ...base, consent: 'agreed', consentVia: 'portal', outcome: 'repeat', closed: false })).toMatch(/You agreed that Ann repeats/);
    expect(statusText({ ...base, consent: 'agreed', consentVia: 'portal', outcome: 'repeat', closed: true })).toBe('Ann will repeat Grade 9.');
    expect(statusText({ ...base, consent: 'pending', consentVia: null, outcome: null, closed: true })).toMatch(/closed this consultation/);
  });
});
