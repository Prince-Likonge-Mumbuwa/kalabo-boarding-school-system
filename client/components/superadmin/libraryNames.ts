// @/components/superadmin/libraryNames.ts — reads a curriculum PDF's file name.
//
// Used by the curriculum library (CurriculumTab.tsx) to:
//   - show a readable title instead of the raw file name
//     ("grade-12-physics-paper-1-2025-marking-scheme.pdf" → "Paper 1 · 2025");
//   - guess the type, subject and class levels of new uploads, so the
//     superAdmin only has to check them.
// Nothing here is saved: the stored name and labels never change.
import { DOC_TYPES, LEVELS, type DocType } from '@/types/ai';

/** File name without folders and ".pdf", with - _ and . turned into spaces. */
const words = (name: string) =>
  name.replace(/^.*[\\/]/, '').replace(/\.pdf$/i, '').replace(/[_\-.]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Lower-case letters and digits only, "&" read as "and": for matching subjects. */
const plain = (s: string) => ` ${s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()} `;

/** "THE PHYSICS SYLLABUS" → "The Physics Syllabus": shouting words are tidied, others left alone. */
function tidyCase(s: string): string {
  const small = new Set(['and', 'of', 'to', 'in', 'the', 'for', 'on', 'a', 'an', 'with', 'or']);
  const keep = new Set(['ICT', 'CDC', 'ECZ', 'GCE', 'CBC', 'II', 'III', 'IV', 'O', 'MOE', 'ZEPH']);
  return s
    .split(' ')
    .map((w, i) => {
      if (keep.has(w) || w !== w.toUpperCase() || !/[A-Z]/.test(w)) return w;
      if (i > 0 && small.has(w.toLowerCase())) return w.toLowerCase();
      return w.charAt(0) + w.slice(1).toLowerCase();
    })
    .join(' ');
}

/** Printing clutter in CDC file names ("CAMERA READY", "5 02 2024 FINAL CORRECTED FOR PRINTING"). */
const CLUTTER = [/\bcamera ready\b/gi, /\b\d{1,2} \d{1,2} \d{4}\b/g, /\bfinal corrected for printing\b/gi, /\bcorrected for printing\b/gi, /\bfinal\b(?=\s*\d*\s*$)/gi, /^\s*final\b/gi];

/** A tidy title from a file name: clutter removed, "Form 1 4" → "Form 1–4", shouting tidied. */
function tidyTitle(name: string): string {
  let t = words(name);
  for (const re of CLUTTER) t = t.replace(re, ' ');
  t = t.replace(/\b(forms?|grades?) (\d{1,2}) (?:to )?(\d{1,2})\b/gi, (_, w: string, a: string, b: string) => `${w} ${a}–${b}`);
  t = t.replace(/\s+/g, ' ').trim();
  return tidyCase(t);
}

export interface PaperInfo {
  paper?: string; // "1", "2"
  year?: string; // "2025"
  /** GCE (private candidates), Specimen or Internal. */
  sitting?: string;
  /** The file is a marking scheme (or questions with solutions). */
  scheme: boolean;
}

/** Paper number, year and sitting from a past paper's file name; null when none is found. */
export function paperInfo(name: string): PaperInfo | null {
  const w = ` ${words(name).toLowerCase()} `;
  const paper = /\bpaper\s*(\d)\b/.exec(w)?.[1];
  const year = /\b(19[89]\d|20\d\d)\b/.exec(w)?.[1];
  if (!paper && !year) return null;
  const sitting = /\bgce\b/.test(w) ? 'GCE' : /\bspecimen\b/.test(w) ? 'Specimen' : /\binternal\b/.test(w) ? 'Internal' : undefined;
  return { paper, year, sitting, scheme: /marking scheme|\bms\b|solutions?|answers?/.test(w) };
}

/**
 * A readable title. Past papers: "Paper 1 · 2025 GCE"; everything else: the
 * file name tidied ("BIOLOGY-SYLABUS-O-LEVEL-FORM-1-4.pdf" → "Biology Sylabus O Level Form 1–4").
 */
export function displayTitle(name: string, docType: DocType): string {
  if (docType === 'past_paper') {
    const p = paperInfo(name);
    if (p && (p.paper || p.year)) return [p.paper && `Paper ${p.paper}`, [p.year, p.sitting].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
  }
  return tidyTitle(name) || name;
}

/** Sorting key for past papers: newest year first, then paper 1 before paper 2. */
export function paperSortKey(name: string): string {
  const p = paperInfo(name);
  return `${9999 - Number(p?.year ?? 0)}-${p?.paper ?? '9'}-${p?.sitting ?? ''}`;
}

/** Other names a subject is written as in file names. */
const SUBJECT_ALIASES: Record<string, string> = {
  'computer studies': 'ICT',
  'add maths': 'Additional Mathematics',
  'additional maths': 'Additional Mathematics',
  maths: 'Mathematics',
  math: 'Mathematics',
  'english language': 'English',
  literature: 'Literature in English',
  agriculture: 'Agricultural Science',
  'civics': 'Civic Education',
  're': 'Religious Education',
  'design and technology studies': 'Design & Technology',
};

/** The school subject a file name mentions (the longest match wins), or ''. */
export function guessSubject(name: string, subjects: string[]): string {
  const w = plain(words(name));
  const candidates: Array<[string, string]> = [
    ...subjects.map((s): [string, string] => [plain(s).trim(), s]),
    ...Object.entries(SUBJECT_ALIASES).map(([alias, s]): [string, string] => [alias, s]),
  ].filter(([key, s]) => key && subjects.includes(s));
  candidates.sort((a, b) => b[0].length - a[0].length);
  return candidates.find(([key]) => w.includes(` ${key} `))?.[1] ?? '';
}

/** The document type a file name suggests, or null. */
export function guessType(name: string): DocType | null {
  const w = plain(words(name));
  if (/ (syllabus|sylabus|syllabi) /.test(w)) return 'syllabus';
  if (/ (module|teachers guide|teacher s guide|teaching guide) /.test(w)) return 'teachers_guide';
  if (/ (paper \d|past paper|marking scheme|specimen|gce) /.test(w) || / (19[89]\d|20\d\d) /.test(w) && / paper /.test(w)) return 'past_paper';
  if (/ (template|format) /.test(w)) return 'template';
  if (/ (textbook|pupil s book|learner s book|student s book) /.test(w)) return 'textbook';
  return null;
}

const FORMS = LEVELS.filter((l) => l.startsWith('Form'));

/** The class levels a file name suggests: "Form 1-4", "Form 2", "Grade 12"; [] when none. */
export function guessLevels(name: string, docType: DocType | null): string[] {
  const w = plain(words(name));
  const range = / forms? (\d) (?:to )?(\d) /.exec(w);
  if (range) {
    const [a, b] = [Number(range[1]), Number(range[2])].sort();
    return FORMS.filter((l) => { const n = Number(l.split(' ')[1]); return n >= a && n <= b; });
  }
  const form = / forms? (\d) /.exec(w);
  if (form && FORMS.includes(`Form ${form[1]}` as (typeof FORMS)[number])) return [`Form ${form[1]}`];
  const grade = / grade (\d{1,2}) /.exec(w);
  if (grade && (LEVELS as readonly string[]).includes(`Grade ${grade[1]}`)) {
    // An ECZ Grade 12 paper examines the whole senior course, labelled Grade 10–12 as the
    // library already does. (The AI uses past papers as question examples at every level.)
    return docType === 'past_paper' && grade[1] === '12' ? ['Grade 10', 'Grade 11', 'Grade 12'] : [`Grade ${grade[1]}`];
  }
  if (/ (o level|ordinary level) /.test(w)) return [...FORMS];
  return [];
}

/** The order the type tabs and type cards are shown in (most used first). */
export const TYPE_ORDER: DocType[] = ['syllabus', 'teachers_guide', 'past_paper', 'textbook', 'template', 'other'].filter((t): t is DocType =>
  (DOC_TYPES as readonly string[]).includes(t),
);
