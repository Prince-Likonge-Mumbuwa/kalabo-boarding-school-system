// Tests for utils/academicTerm.ts: the school calendar (term dates set by the
// admin), and the old fixed months when nothing is set.
import { afterEach, describe, expect, it } from 'vitest';
import {
  checkYearDates,
  getAllTermsForYear,
  getCurrentAcademicTerm,
  getNextAcademicTerm,
  getPreviousAcademicTerm,
  getSchoolCalendarVersion,
  getSchoolStatus,
  getTermWeek,
  setSchoolCalendar,
  subscribeSchoolCalendar,
} from './academicTerm';

const day = (y: number, m: number, d: number, h = 10) => new Date(y, m - 1, d, h);

const CAL = {
  '2026': {
    'Term 1': { start: '2026-01-13', end: '2026-04-10' },
    'Term 2': { start: '2026-05-05', end: '2026-08-07' },
    'Term 3': { start: '2026-09-08', end: '2026-12-04' },
  },
  '2027': { 'Term 1': { start: '2027-01-12', end: '2027-04-09' } },
};

afterEach(() => setSchoolCalendar({}));

describe('without a school calendar (old fixed months)', () => {
  it('works exactly as before', () => {
    expect(getCurrentAcademicTerm(day(2026, 3, 15)).label).toBe('Term 1 2026');
    expect(getCurrentAcademicTerm(day(2026, 6, 1)).label).toBe('Term 2 2026');
    expect(getCurrentAcademicTerm(day(2026, 12, 14)).label).toBe('Term 3 2026');
    expect(getCurrentAcademicTerm(day(2027, 1, 5)).label).toBe('Term 1 2027');
    expect(getCurrentAcademicTerm(day(2026, 12, 14)).datesSet).toBe(false);
  });
});

describe('with the school calendar', () => {
  it('keeps the closed term as current through the holiday', () => {
    setSchoolCalendar(CAL);
    const t = getCurrentAcademicTerm(day(2026, 12, 14));
    expect(t.label).toBe('Term 3 2026');
    expect(t.datesSet).toBe(true);
    // Before, 1 January flipped to Term 1. Now it waits for the opening day.
    expect(getCurrentAcademicTerm(day(2027, 1, 5)).label).toBe('Term 3 2026');
    expect(getCurrentAcademicTerm(day(2027, 1, 12, 0)).label).toBe('Term 1 2027');
    // Holiday between Term 1 and Term 2: still Term 1.
    expect(getCurrentAcademicTerm(day(2026, 4, 25)).label).toBe('Term 1 2026');
  });

  it('says schools are closed, and when the next term opens (the "week 15" problem)', () => {
    setSchoolCalendar(CAL);
    const s = getSchoolStatus(day(2026, 12, 14));
    expect(s.state).toBe('closed');
    expect(s.term.label).toBe('Term 3 2026');
    expect(s.week).toBe(s.totalWeeks); // never "week 15" of a 13-week term
    expect(s.totalWeeks).toBe(13);
    expect(s.next.label).toBe('Term 1 2027');
    expect(s.next.startDate.getDate()).toBe(12);
    expect(s.daysToOpen).toBe(29);
  });

  it('counts weeks from the opening day', () => {
    setSchoolCalendar(CAL);
    const t3 = getCurrentAcademicTerm(day(2026, 9, 8));
    expect(getTermWeek(t3, day(2026, 9, 8)).week).toBe(1);
    expect(getTermWeek(t3, day(2026, 9, 14)).week).toBe(1);
    expect(getTermWeek(t3, day(2026, 9, 15)).week).toBe(2);
    const s = getSchoolStatus(day(2026, 11, 20));
    expect(s.state).toBe('open');
    expect(s.week).toBe(11);
    expect(s.daysToClose).toBe(14);
  });

  it('closing day itself is still open', () => {
    setSchoolCalendar(CAL);
    expect(getSchoolStatus(day(2026, 12, 4, 16)).state).toBe('open');
    expect(getSchoolStatus(day(2026, 12, 5, 8)).state).toBe('closed');
  });

  it('mixes set and unset terms, and previous/next follow the calendar', () => {
    setSchoolCalendar({ '2026': { 'Term 3': { start: '2026-09-08', end: '2026-12-04' } } });
    const t3 = getCurrentAcademicTerm(day(2026, 12, 14));
    expect(t3.endDate.getDate()).toBe(4);
    const next = getNextAcademicTerm(t3);
    expect(next.label).toBe('Term 1 2027');
    expect(next.datesSet).toBe(false); // not set: default 1 January
    expect(getPreviousAcademicTerm(t3).startDate.getMonth()).toBe(4); // Term 2 default, 1 May
    expect(getAllTermsForYear(2026).map(t => t.datesSet)).toEqual([false, false, true]);
    // Not set, so 1 Jan 2027 is Term 1 as before.
    expect(getCurrentAcademicTerm(day(2027, 1, 2)).label).toBe('Term 1 2027');
  });

  it('ignores broken entries and tells listeners about changes', () => {
    let calls = 0;
    const off = subscribeSchoolCalendar(() => { calls++; });
    const v = getSchoolCalendarVersion();
    setSchoolCalendar({ '2026': { 'Term 3': { start: '2026-12-04', end: '2026-09-08' } }, nonsense: 1 });
    expect(getCurrentAcademicTerm(day(2026, 12, 14)).datesSet).toBe(false);
    setSchoolCalendar(CAL);
    setSchoolCalendar(CAL); // same again: no change
    off();
    expect(calls).toBe(1);
    expect(getSchoolCalendarVersion()).toBe(v + 1);
  });
});

describe('checking dates before saving', () => {
  it('accepts a good year', () => {
    expect(checkYearDates(2026, CAL['2026'], { nextTerm1Start: '2027-01-12' })).toEqual([]);
  });
  it('finds the usual mistakes', () => {
    const p = checkYearDates(2027, {
      'Term 1': { start: '2027-01-12', end: '2027-04-09' },
      'Term 2': { start: '2027-04-01', end: '2027-08-06' },
      'Term 3': { start: '2027-09-10', end: '' },
    }, { prevTerm3End: '2027-01-15' });
    expect(p.length).toBe(3);
    expect(p[0]).toMatch(/Term 1 opens .* before Term 3 2026 closes/);
    expect(p[1]).toMatch(/Term 2 opens .* before Term 1 2027 closes/);
    expect(p[2]).toMatch(/Term 3: enter both/);
    expect(checkYearDates(2027, { 'Term 1': { start: '2027-04-09', end: '2027-01-12' } })[0]).toMatch(/closing date is before/);
  });
});
