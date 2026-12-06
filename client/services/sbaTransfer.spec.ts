// SBA continuity for transfers: marks brought in from another school, and the
// record printed for a learner who leaves. Runs the real sbaService against
// the in-memory Firestore in test/fakeFirestore.ts.
import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('firebase/firestore', async () => await import('../test/fakeFirestore'));
vi.mock('@/lib/auditedFirestore', async () => await import('../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({}), onAuthStateChanged: () => () => {} }));

import { resetStore, getDocData } from '../test/fakeFirestore';
import { sbaService } from './sbaService';
import { getAllSeedConfigs } from './sbaConfig';
import {
  buildTransferRecordRows,
  examYearFor,
  formsUpTo,
  isCarriedTask,
  mergeTasks,
  parseCarriedCell,
  validateCarried,
} from './sbaTransfer';
import type { SbaResult } from '@/types/sba';

const maths = () => getAllSeedConfigs().find(c => c.subjectCode === '4016')!;

const seed = () =>
  resetStore({
    sba_config: Object.fromEntries(getAllSeedConfigs().map(c => [c.subjectCode, { ...c, id: c.subjectCode }])),
    classes: { c2a: { name: 'Form 2A', level: 2 } },
    learners: { L1: { studentId: 'F2A_007', fullName: 'Mwila Chanda', classId: 'c2a', classType: 'form', status: 'active' } },
    teacher_assignments: {
      a1: { classId: 'c2a', className: 'Form 2A', subject: 'Physics', teacherId: 'tMaths', teacherName: 'J. Mwale' },
      a2: { classId: 'c2a', className: 'Form 2A', subject: 'Form Teacher', teacherId: 'tForm' },
    },
  });

const year = examYearFor(2);
const recId = `L1_${'Physics'.replace(/[^A-Za-z0-9]/g, '_')}_${year}`;

const baseInput = () => ({
  learnerId: 'L1',
  customStudentId: 'F2A_007',
  studentName: 'Mwila Chanda',
  classId: 'c2a',
  className: 'Form 2A',
  level: 2,
  examYear: year,
  fromSchool: 'Mongu Secondary School',
  receivedOn: '2026-12-01',
  recordedBy: 'tForm',
  recordedByName: 'Form Teacher',
});

describe('SBA transfer helpers', () => {
  it('reads typed cells: blank, x, nc and marks', () => {
    expect(parseCarriedCell('')).toBeNull();
    expect(parseCarriedCell('X')).toBe(-1);
    expect(parseCarriedCell('nc')).toBe(-2);
    expect(parseCarriedCell('14.5')).toBe(14.5);
    expect(parseCarriedCell('abc')).toBeNaN();
  });

  it('a learner can bring marks up to their current form only', () => {
    expect(formsUpTo(1)).toEqual(['form1']);
    expect(formsUpTo(2)).toEqual(['form1', 'form2']);
    expect(formsUpTo(4)).toEqual(['form1', 'form2', 'form3']);
    const p = validateCarried({ form3: [10, null, null, null, null, null] }, maths(), 2);
    expect(p.join(' ')).toMatch(/above the learner's form/);
  });

  it('refuses a mark above the task full mark', () => {
    const p = validateCarried({ form1: [17, 10] }, maths(), 2); // 100/6 = 16.66 per task
    expect(p.join(' ')).toMatch(/task 1: 17 is above 16.66/);
    expect(validateCarried({ form1: [16, -1, -2, null] }, maths(), 2)).toEqual([]);
  });

  it("this school's own marks win; carried marks fill the gaps", () => {
    const m = mergeTasks([12, null, null], [15, 9, null], 3);
    expect(m.tasks).toEqual([12, 9, null]);
    expect(m.fromCarried).toEqual([false, true, false]);
  });
});

describe('Transfer in: saving marks from the previous school', () => {
  beforeEach(seed);

  it('lists the class SBA subjects with the id SBA Entry uses', async () => {
    const subs = await sbaService.getSbaSubjectsForClass('c2a');
    expect(subs.map(s => s.subjectCode)).toEqual(['4016']);
    expect(subs[0].subjectId).toBe('Physics');
    expect(subs[0].teacherName).toBe('J. Mwale');
  });

  it('writes carried Form 1 tasks into the learner\'s normal SBA record, with totals', async () => {
    await sbaService.saveTransferInSba({
      ...baseInput(),
      subjects: [{ subjectId: 'Physics', subjectCode: '4016', teacherId: 'tMaths', teacherName: 'J. Mwale', carried: { form1: [15, 14, 16, 12, 13, 10] } }],
    });
    const r = getDocData('sba_results', recId) as SbaResult;
    expect(r.form1Tasks).toEqual([15, 14, 16, 12, 13, 10]);
    expect(r.form1Mark).toBe(80);
    expect(r.classId).toBe('c2a');
    expect(r.teacherName).toBe('J. Mwale');
    expect(r.transferIn?.fromSchool).toBe('Mongu Secondary School');
    expect(isCarriedTask(r, 'form1', 0)).toBe(true);
  });

  it('keeps marks this school already entered and fills only the gaps', async () => {
    await sbaService.saveSbaMarks({
      classId: 'c2a', className: 'Form 2A', subjectId: 'Physics', subjectName: 'Physics',
      subjectCode: '4016', teacherId: 'tMaths', teacherName: 'J. Mwale', examYear: year,
      students: [{ studentId: 'L1', studentName: 'Mwila Chanda', form2Tasks: [11, null, null, null, null, null] }],
    });
    await sbaService.saveTransferInSba({
      ...baseInput(),
      subjects: [{ subjectId: 'Physics', subjectCode: '4016', carried: { form1: [10, 10, 10, 10, 10, 10], form2: [16, 8, null, null, null, null] } }],
    });
    const r = getDocData('sba_results', recId) as SbaResult;
    expect(r.form2Tasks.slice(0, 2)).toEqual([11, 8]);    // own 11 kept, carried 8 fills task 2
    expect(isCarriedTask(r, 'form2', 0)).toBe(false);
    expect(isCarriedTask(r, 'form2', 1)).toBe(true);
    expect(r.form1Mark).toBe(60);
  });

  it('saving again corrects the carried marks instead of keeping the old ones', async () => {
    const save = (form1: Array<number | null>) =>
      sbaService.saveTransferInSba({ ...baseInput(), subjects: [{ subjectId: 'Physics', subjectCode: '4016', carried: { form1 } }] });
    await save([15, 14, 16, 12, 13, 10]);
    await save([5, null, null, null, null, null]);
    const r = getDocData('sba_results', recId) as SbaResult;
    expect(r.form1Tasks).toEqual([5, null, null, null, null, null]);
    expect(r.form1Mark).toBeNull(); // incomplete form now
  });

  it("the subject teacher's normal save keeps the transfer details", async () => {
    await sbaService.saveTransferInSba({
      ...baseInput(),
      subjects: [{ subjectId: 'Physics', subjectCode: '4016', carried: { form1: [15, 14, 16, 12, 13, 10] } }],
    });
    await sbaService.saveSbaMarks({
      classId: 'c2a', className: 'Form 2A', subjectId: 'Physics', subjectName: 'Physics',
      subjectCode: '4016', teacherId: 'tMaths', teacherName: 'J. Mwale', examYear: year, overwrite: true,
      students: [{ studentId: 'L1', studentName: 'Mwila Chanda', form1Tasks: [15, 14, 16, 12, 13, 10], form2Tasks: [12, null, null, null, null, null] }],
    });
    const r = getDocData('sba_results', recId) as SbaResult;
    expect(r.transferIn?.fromSchool).toBe('Mongu Secondary School');
    expect(r.form2Tasks[0]).toBe(12);
  });

  it('refuses a missing school name or a bad mark, and writes nothing', async () => {
    await expect(
      sbaService.saveTransferInSba({ ...baseInput(), fromSchool: ' ', subjects: [] })
    ).rejects.toThrow(/previous school/);
    await expect(
      sbaService.saveTransferInSba({
        ...baseInput(),
        subjects: [{ subjectId: 'Physics', subjectCode: '4016', carried: { form1: [40] } }],
      })
    ).rejects.toThrow(/above/);
    expect(getDocData('sba_results', recId)).toBeUndefined();
  });
});

describe('Transfer out: the printed record', () => {
  beforeEach(seed);

  it('lists every form total and task, and marks carried forms', async () => {
    await sbaService.saveTransferInSba({
      ...baseInput(),
      subjects: [{ subjectId: 'Physics', subjectCode: '4016', carried: { form1: [15, 14, 16, 12, 13, 10] } }],
    });
    const results = await sbaService.getSbaResultsForStudent('L1', year);
    const rows = buildTransferRecordRows(results, getAllSeedConfigs());
    expect(rows).toHaveLength(1);
    expect(rows[0].forms[0]).toMatchObject({ total: '80/100', tasks: '15, 14, 16, 12, 13, 10', carried: true });
    expect(rows[0].forms[1]).toMatchObject({ total: '—', carried: false });
    expect(rows[0].fromSchool).toBe('Mongu Secondary School');
  });
});
