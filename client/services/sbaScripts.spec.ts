import { describe, expect, it } from 'vitest';
import { isSbaScriptTitle, sbaChoicesFromScans, sbaScriptSuggestions, sbaScriptTitle } from './sbaScripts';

const task = { subjectName: 'Physics', className: 'Grade 12A', formLabel: 'Form 3', taskNumber: 2, examYear: 2026 };

describe('sbaScriptTitle', () => {
  it('names the subject, class, form, task and exam year', () => {
    expect(sbaScriptTitle(task)).toBe('SBA Physics Grade 12A · Form 3 Task 2 (2026)');
  });
  it('is the same for the same task and different for another task', () => {
    expect(sbaScriptTitle({ ...task })).toBe(sbaScriptTitle(task));
    expect(sbaScriptTitle({ ...task, taskNumber: 3 })).not.toBe(sbaScriptTitle(task));
    expect(sbaScriptTitle({ ...task, formLabel: 'Form 2' })).not.toBe(sbaScriptTitle(task));
  });
  it('is recognised as an SBA script title, and an assessment title is not', () => {
    expect(isSbaScriptTitle(sbaScriptTitle(task))).toBe(true);
    expect(isSbaScriptTitle('Week 4 test: Physics Form 3A')).toBe(false);
    expect(isSbaScriptTitle(undefined)).toBe(false);
  });
});

describe('sbaScriptSuggestions', () => {
  const m = (learner: string, mark: number | null) => ({ learner, mark });

  it('suggests the highest, the one nearest the mean, and the lowest', () => {
    const s = sbaScriptSuggestions([m('A', 18), m('B', 5), m('C', 12), m('D', 9), m('E', 11)], 20);
    expect(s.highest).toEqual({ learner: 'A', mark: 18, outOf: 20 });
    expect(s.lowest).toEqual({ learner: 'B', mark: 5, outOf: 20 });
    expect(s.average).toEqual({ learner: 'E', mark: 11, outOf: 20 }); // mean 11
  });

  it('leaves out learners who were absent (X = -1), not conducted (NC = -2) or have no mark', () => {
    const s = sbaScriptSuggestions([m('A', 15), m('B', -1), m('C', -2), m('D', null), m('E', 7)], 20);
    expect(s.highest?.learner).toBe('A');
    expect(s.lowest?.learner).toBe('E');
  });

  it('a zero mark is a real mark', () => {
    expect(sbaScriptSuggestions([m('A', 0), m('B', 10)], 20).lowest).toEqual({ learner: 'A', mark: 0, outOf: 20 });
  });

  it('with one or two learners it still answers, and with none it suggests nothing', () => {
    expect(sbaScriptSuggestions([m('A', 10)], 20)).toEqual({
      highest: { learner: 'A', mark: 10, outOf: 20 }, average: { learner: 'A', mark: 10, outOf: 20 }, lowest: { learner: 'A', mark: 10, outOf: 20 },
    });
    expect(Object.keys(sbaScriptSuggestions([m('A', 10), m('B', 4)], 20))).toHaveLength(3);
    expect(sbaScriptSuggestions([], 20)).toEqual({});
    expect(sbaScriptSuggestions([m('A', -1), m('B', null)], 20)).toEqual({});
  });

  it('the average is not the highest or lowest when there are others between', () => {
    const s = sbaScriptSuggestions([m('A', 20), m('B', 12), m('C', 1)], 20);
    expect(s.average?.learner).toBe('B');
  });

  it('ties are broken by name so the suggestion does not jump around', () => {
    const s = sbaScriptSuggestions([m('Zed', 10), m('Amy', 10), m('Bob', 3)], 20);
    expect(s.highest?.learner).toBe('Amy');
  });
});

describe('sbaChoicesFromScans — SBA tasks listed in the eFile beside the assessments', () => {
  const t1 = sbaScriptTitle(task);
  const t2 = sbaScriptTitle({ ...task, taskNumber: 3 });

  it('lists each SBA task that has scripts once', () => {
    const scans = [
      { title: t1, outOf: 20 }, { title: t1, outOf: 20 }, { title: t2, outOf: 30 },
    ];
    expect(sbaChoicesFromScans(scans, new Set())).toEqual([{ title: t1, outOf: 20 }, { title: t2, outOf: 30 }]);
  });

  it('leaves out assessments (they have an id or are not SBA titles) and choices already listed', () => {
    const scans = [
      { title: 'Week 4 test: Physics', assessmentId: 'doc1' },
      { title: 'Form 3A Week 8 test' },
      { title: t1 },
      { title: t2 },
    ];
    expect(sbaChoicesFromScans(scans, new Set([t2])).map(c => c.title)).toEqual([t1]);
  });

  it('nothing scanned, nothing listed', () => {
    expect(sbaChoicesFromScans([], new Set())).toEqual([]);
  });
});
