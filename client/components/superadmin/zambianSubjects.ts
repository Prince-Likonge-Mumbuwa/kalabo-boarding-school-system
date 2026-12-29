// superadmin/zambianSubjects.ts: the secondary subjects taught in Zambia, and
// what the AI has for each one. The Curriculum section is drawn from this, so
// a subject with nothing uploaded still has its row.
//
// To add a subject: one line in SUBJECT_LIST. `also` holds the other names the
// same subject is written as on uploads; subjects that share material on the AI
// server (rag/subjectGroups.ts) share a row here too.
import type { CurriculumDocument, CurriculumMapSummary, DocType } from '@/types/ai';
import { guessLevels, paperInfo } from './libraryNames';

export interface ZambianSubject { name: string; area: string; also?: string[] }

const area = (name: string, subjects: (string | [string, ...string[]])[]): ZambianSubject[] =>
  subjects.map((s) => (typeof s === 'string' ? { name: s, area: name } : { name: s[0], area: name, also: s.slice(1) }));

export const SUBJECT_LIST: ZambianSubject[] = [
  ...area('Mathematics and science', [
    ['Mathematics', 'Maths', 'Math'], ['Additional Mathematics', 'Add Maths'],
    'Biology', 'Chemistry', 'Physics', ['Integrated Science', 'Science'], ['Agricultural Science', 'Agriculture'],
  ]),
  ...area('Languages', [
    ['English', 'English Language'], ['Literature in English', 'Literature', 'English Literature'],
    ['Zambian Languages', 'Zambian Language', 'Icibemba', 'Cinyanja', 'Chitonga', 'Silozi', 'Kiikaonde', 'Lunda', 'Luvale'],
    'Literature in Zambian Languages', 'French', 'Chinese', 'Portuguese', 'Swahili',
  ]),
  ...area('Social sciences', [
    'Geography', 'History', ['Civic Education', 'Civics'], ['Religious Education', 'RE', 'Religious Studies'], 'Social Studies',
  ]),
  ...area('Business', [
    ['Principles of Accounts', 'Accounts', 'POA', 'Accounting', 'Book-keeping'], 'Commerce', 'Business Studies', 'Economics',
  ]),
  ...area('Technology', [['ICT', 'Computer Studies', 'Computer Science'], ['Design & Technology', 'Design and Technology Studies']]),
  ...area('Practical and creative', [
    'Food & Nutrition', 'Fashion & Fabrics', ['Home Economics', 'Home Management'], 'Hospitality Management', 'Travel & Tourism',
    'Art & Design', 'Music', ['Physical Education', 'PE', 'Physical Education and Sport'],
  ]),
];

/** The three things every subject needs. */
export type Need = 'syllabus' | 'teachers_guide' | 'past_paper';
export const NEEDS: Need[] = ['syllabus', 'teachers_guide', 'past_paper'];

/** "Art & Design" = "Art and Design": lower case, letters and digits only (as on the AI server). */
const key = (s: string) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const BY_NAME = new Map(SUBJECT_LIST.flatMap((s) => [s.name, ...(s.also ?? [])].map((n) => [key(n), s] as const)));
/** The subject's row for a label on a document ("Computer Studies" → ICT), if it is on the list. */
export const subjectOf = (label: string): ZambianSubject | undefined => BY_NAME.get(key(label));

export interface SubjectCoverage extends ZambianSubject {
  documents: CurriculumDocument[];
  syllabi: CurriculumDocument[];
  modules: CurriculumDocument[];
  papers: CurriculumDocument[];
  /** Textbooks, templates and the rest. */
  others: CurriculumDocument[];
  maps: CurriculumMapSummary[];
  /** The syllabus covers Forms 1–4 (2023 curriculum) / the Grades (2013 curriculum). */
  forms: boolean;
  grades: boolean;
  /** The forms its teaching modules are for: [1, 2]. */
  moduleForms: number[];
  /** The years its past papers are from, oldest first: [2024, 2026]. */
  paperYears: number[];
  missing: Need[];
  state: 'complete' | 'partial' | 'empty';
}

/** A document the AI can use, or is about to: a failed upload does not count as "we have it". */
const usable = (d: CurriculumDocument) => d.status !== 'failed';

/** The forms a teaching module is for: from its file name when it says so ("Form 2 Term 3 Module"), else its labels. */
export function moduleLevels(d: CurriculumDocument): string[] {
  const named = guessLevels(d.name, 'teachers_guide');
  return named.length ? named : d.levels;
}

export function coverageOf(subject: ZambianSubject, documents: CurriculumDocument[], maps: CurriculumMapSummary[]): SubjectCoverage {
  const own = documents.filter((d) => (subjectOf(d.subject) ?? { name: d.subject }).name === subject.name);
  const kind = (t: DocType) => own.filter((d) => d.docType === t);
  const syllabi = kind('syllabus'), modules = kind('teachers_guide'), papers = kind('past_paper');
  const levels = syllabi.filter(usable).flatMap((d) => d.levels);
  const missing = NEEDS.filter((n) => !kind(n).some(usable));
  return {
    ...subject, documents: own, syllabi, modules, papers,
    others: own.filter((d) => !(NEEDS as DocType[]).includes(d.docType)),
    maps: maps.filter((m) => syllabi.some((d) => d.id === m.documentId)),
    forms: levels.some((l) => l.startsWith('Form')),
    grades: levels.some((l) => l.startsWith('Grade')),
    moduleForms: [...new Set(modules.filter(usable).flatMap(moduleLevels).filter((l) => l.startsWith('Form')).map((l) => Number(l.split(' ')[1])))].sort(),
    paperYears: [...new Set(papers.filter(usable).map((d) => Number(paperInfo(d.name)?.year)).filter(Boolean))].sort(),
    missing,
    state: missing.length === 0 ? 'complete' : missing.length === NEEDS.length ? 'empty' : 'partial',
  };
}

/** Every subject on the list, then any other subject something was uploaded for. */
export function curriculumCoverage(documents: CurriculumDocument[], maps: CurriculumMapSummary[]): SubjectCoverage[] {
  const extra = [...new Set(documents.map((d) => d.subject).filter((s) => !subjectOf(s)))].sort().map((name) => ({ name, area: 'Other subjects' }));
  return [...SUBJECT_LIST, ...extra].map((s) => coverageOf(s, documents, maps));
}
