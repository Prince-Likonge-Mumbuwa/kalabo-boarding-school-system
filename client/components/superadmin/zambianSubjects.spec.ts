import { describe, expect, it } from 'vitest';
import type { CurriculumDocument, CurriculumMapSummary } from '@/types/ai';
import { SUBJECT_LIST, curriculumCoverage, subjectOf } from './zambianSubjects';

const FORMS = ['Form 1', 'Form 2', 'Form 3', 'Form 4'];
const doc = (id: string, subject: string, docType: CurriculumDocument['docType'], name = `${id}.pdf`, more: Partial<CurriculumDocument> = {}): CurriculumDocument =>
  ({ id, name, size: 1, subject, levels: FORMS, docType, uploadedAt: '2026-12-01T00:00:00Z', status: 'indexed', ...more });

describe('curriculum coverage', () => {
  it('lists every subject even when nothing is uploaded, each name once', () => {
    const rows = curriculumCoverage([], []);
    expect(rows).toHaveLength(SUBJECT_LIST.length);
    expect(rows.every((r) => r.state === 'empty' && r.missing.length === 3)).toBe(true);
    expect(new Set(rows.map((r) => r.name)).size).toBe(rows.length);
  });
  it('puts the ways a subject is written on one row', () => {
    expect(subjectOf('Computer Studies')?.name).toBe('ICT');
    expect(subjectOf('Art and Design')?.name).toBe('Art & Design');
    expect(subjectOf('English Language')?.name).toBe('English');
    const ict = curriculumCoverage([doc('a', 'ICT', 'syllabus'), doc('b', 'Computer Science', 'teachers_guide', 'Form 2 Module.pdf')], []).find((r) => r.name === 'ICT')!;
    expect(ict).toMatchObject({ state: 'partial', missing: ['past_paper'], forms: true, grades: false, moduleForms: [2] });
  });
  it('is complete with a syllabus, a module and a past paper; a failed upload does not count', () => {
    const all = [doc('a', 'Biology', 'syllabus'), doc('b', 'Biology', 'teachers_guide'), doc('c', 'Biology', 'past_paper', 'Grade 12 Biology Paper 1 2025.pdf')];
    const of = (d: CurriculumDocument[]) => curriculumCoverage(d, []).find((r) => r.name === 'Biology')!;
    expect(of(all)).toMatchObject({ state: 'complete', paperYears: [2025] });
    expect(of([...all.slice(0, 2), { ...all[2]!, status: 'failed' }]).missing).toEqual(['past_paper']);
  });
  it('keeps a subject that is not on the list, and links maps to their syllabus', () => {
    const map = { id: 'm', documentId: 'z', subject: 'Aviation', status: 'draft' } as CurriculumMapSummary;
    const row = curriculumCoverage([doc('z', 'Aviation', 'syllabus')], [map]).pop()!;
    expect(row).toMatchObject({ name: 'Aviation', area: 'Other subjects' });
    expect(row.maps).toHaveLength(1);
  });
});
