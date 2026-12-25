import { describe, it, expect } from 'vitest';
import { repeatReportHtml } from './repeatReport';
import type { RepeatNotice } from '@/services/repeatNotice';

const n = (id: string, name: string, cls: string, extra: Partial<RepeatNotice> = {}): RepeatNotice => ({
  id, year: 2026, learnerId: id, learnerName: name, className: cls, subjectsWritten: 8,
  failed: [{ subjectId: 'm', subjectName: 'Mathematics', average: 22, tests: 9 }], guardianName: 'Guardian', guardianPhone: '0977',
  code: 'SECRET', smsSentAt: null, smsError: null, smsCount: 0, consent: 'pending', consentVia: null, consentAt: null, consentByName: null,
  note: '', createdAt: '', ...extra,
});

describe('repeat report', () => {
  it('lists learners by class with subjects, answers, office flag and a signature column; no codes', () => {
    const html = repeatReportHtml(2026, [
      n('b', 'Zed <b>Banda</b>', 'Form 2A', { consent: 'agreed', consentVia: 'office', consentAt: '2026-12-22T10:00:00Z' }),
      n('a', 'Ann Phiri', 'Form 1A', { guardianPhone: '' }),
    ], new Date('2026-12-23'));
    expect(html.indexOf('Ann Phiri')).toBeLessThan(html.indexOf('Zed'));
    expect(html).toContain('Zed &lt;b&gt;Banda&lt;/b&gt;');
    expect(html).toContain('Mathematics 22%');
    expect(html).toContain("Parent's signature");
    expect(html).toContain('more than 5 subjects');
    expect(html.match(/Come to office/g)).toHaveLength(1);
    expect(html).toContain('no phone');
    expect(html).not.toContain('SECRET');
  });
});
