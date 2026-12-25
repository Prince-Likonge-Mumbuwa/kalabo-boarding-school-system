import { describe, it, expect } from 'vitest';
import { repeatListCsv, repeatListHtml, repeatReportHtml } from './repeatReport';
import type { RepeatNotice } from '@/services/repeatNotice';

const n = (id: string, name: string, cls: string, extra: Partial<RepeatNotice> = {}): RepeatNotice => ({
  id, year: 2026, learnerId: id, learnerName: name, className: cls, subjectsWritten: 8,
  failed: [{ subjectId: 'm', subjectName: 'Mathematics', average: 22, tests: 9 }], guardianName: 'Guardian', guardianPhone: '0977',
  code: 'SECRET', smsSentAt: null, smsError: null, smsCount: 0, consent: 'pending', consentVia: null, consentAt: null, consentByName: null,
  note: '', createdAt: '', outcome: null, outcomeAt: null, outcomeByName: null, withdrawn: false, ...extra,
});

describe('repeat report', () => {
  it('lists learners by class with subjects, answers, office flag and a signature column; no codes', () => {
    const html = repeatReportHtml(2026, [
      n('b', 'Zed <b>Banda</b>', 'Form 2A', { consent: 'agreed', consentVia: 'office', consentAt: '2026-12-22T10:00:00Z', outcome: 'repeat' }),
      n('a', 'Ann Phiri', 'Form 1A', { guardianPhone: '' }),
      n('w', 'Withdrawn Learner', 'Form 1A', { withdrawn: true }),
    ], new Date('2026-12-23'));
    expect(html).not.toContain('Withdrawn Learner');
    expect(html.indexOf('Ann Phiri')).toBeLessThan(html.indexOf('Zed'));
    expect(html).toContain('Zed &lt;b&gt;Banda&lt;/b&gt;');
    expect(html).toContain('Mathematics 22%');
    expect(html).toContain("Parent's signature");
    expect(html).toContain('more than 5 subjects');
    expect(html.match(/Come to office/g)).toHaveLength(1);
    expect(html).toContain('no phone');
    expect(html).not.toContain('SECRET');
    expect(html).toContain('<td>Repeats</td>');
    expect(html).toContain('<i>Not concluded</i>');
  });

  it('plain list: grouped by class, with the reason and what the transition will do', () => {
    const flag = (n: number) => ({ learnerId: 'x', subjectsWritten: 9, shouldRepeat: true, failed: Array.from({ length: n }, (_, i) => ({ subjectId: `s${i}`, subjectName: `Subj${i}`, average: 10 + i, tests: 9 })) });
    const rows = [
      { fullName: 'Zed Banda', className: 'Form 2A', flag: flag(6), decision: 'Repeat' },
      { fullName: 'Ann Phiri', className: 'Form 1A', flag: flag(7), decision: 'Promote to Form 2A' },
    ];
    const html = repeatListHtml(2026, rows, new Date('2026-12-25'));
    expect(html.indexOf('Form 1A — 1 learner')).toBeLessThan(html.indexOf('Form 2A — 1 learner'));
    expect(html).toContain('7 of 9');
    expect(html).toContain('Subj0 <b>10%</b>');
    expect(html).toContain('Promote to Form 2A');
    expect(html).toContain('(2 learners)');
    const csv = repeatListCsv(2026, rows);
    expect(csv[0]).toEqual(['Year', 'Learner', 'Class', 'Subjects failed', 'Subjects written', 'Reason: subjects failed (year average)', 'Outcome']);
    expect(csv[1].slice(0, 4)).toEqual(['2026', 'Ann Phiri', 'Form 1A', '7']);
    expect(csv[2][5]).toBe('Subj0 10%; Subj1 11%; Subj2 12%; Subj3 13%; Subj4 14%; Subj5 15%');
  });
});
