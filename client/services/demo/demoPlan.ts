// @/services/demo/demoPlan.ts — WHAT the demo school contains (pure).
//
// Classes, subjects, learner names, marks, SBA tasks and attendance are made
// up here, from a fixed seed, so every "Load demo data" gives the same
// school. demoSeeder.ts then saves it through the app's own services.
// Nothing here reads or writes the database.

import {
  getAllTermsForYear,
  getCurrentAcademicTerm,
  getPreviousAcademicTerm,
  type AcademicTermInfo,
  type TermName,
} from '@/utils/academicTerm';

// ==================== RANDOM (repeatable) ====================

/** Small seeded random generator (mulberry32): same seed, same school. */
export function makeRandom(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = () => {
    // Box–Muller
    const u = Math.max(next(), 1e-9);
    const v = next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)];
  const int = (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1));
  return { next, normal, pick, int };
}
export type Random = ReturnType<typeof makeRandom>;

// ==================== CLASSES AND SUBJECTS ====================

const CORE = ['English', 'Mathematics', 'Biology', 'Chemistry', 'Physics', 'Geography', 'Civic Education'];

export interface DemoClass {
  name: string;           // "Form 2A"
  type: 'form' | 'grade';
  level: number;
  section: string;
  subjects: string[];
  size: number;           // learners
}

export const DEMO_CLASSES: DemoClass[] = [
  { name: 'Form 1A', type: 'form', level: 1, section: 'A', subjects: [...CORE, 'Religious Education', 'Computer Science'], size: 34 },
  { name: 'Form 1B', type: 'form', level: 1, section: 'B', subjects: [...CORE, 'Religious Education', 'Agricultural Science'], size: 32 },
  { name: 'Form 2A', type: 'form', level: 2, section: 'A', subjects: [...CORE, 'Religious Education', 'Computer Science'], size: 33 },
  { name: 'Form 2B', type: 'form', level: 2, section: 'B', subjects: [...CORE, 'Religious Education', 'Agricultural Science'], size: 31 },
  { name: 'Form 3A', type: 'form', level: 3, section: 'A', subjects: [...CORE, 'Religious Education', 'Computer Science'], size: 30 },
  { name: 'Form 3B', type: 'form', level: 3, section: 'B', subjects: [...CORE, 'Religious Education', 'Agricultural Science'], size: 29 },
  { name: 'Grade 12A', type: 'grade', level: 12, section: 'A', subjects: [...CORE, 'Principles of Accounts', 'Commerce'], size: 28 },
  { name: 'Grade 12B', type: 'grade', level: 12, section: 'B', subjects: [...CORE, 'Principles of Accounts', 'Commerce'], size: 27 },
];

/** How hard a subject is (percentage points off the average). */
const DIFFICULTY: Record<string, number> = {
  Mathematics: 9, Physics: 8, Chemistry: 7, 'Principles of Accounts': 5, Biology: 3,
  'Computer Science': 1, Geography: 0, Commerce: -2, English: 2, 'Agricultural Science': -3,
  'Civic Education': -4, 'Religious Education': -6,
};

/** Departments and the subjects they own (system/departments). */
export const DEMO_DEPARTMENT_SUBJECTS: Record<string, string[]> = {
  Languages: ['English', 'Literature in English', 'Silozi'],
  Mathematics: ['Mathematics', 'Additional Mathematics'],
  'Natural Sciences': ['Biology', 'Chemistry', 'Physics', 'Integrated Science'],
  'Social Sciences': ['Geography', 'History', 'Civic Education', 'Religious Education'],
  'Practical Subjects': ['Computer Science', 'ICT', 'Agricultural Science'],
  'Business Studies': ['Principles of Accounts', 'Commerce'],
  'Expressive Arts': ['Music', 'Physical Education'],
};

/** HoDs: demo staff key → department. */
export const DEMO_HODS: Record<string, string> = {
  'demo-hod': 'Natural Sciences',
  'demo-t05': 'Languages',
  'demo-t07': 'Mathematics',
  'demo-t13': 'Social Sciences',
};

/** Fixed parts of the timetable of who teaches what (so the demo logins have classes). */
export const DEMO_FIXED_ALLOCATIONS: Array<{ teacher: string; className: string; subject: string }> = [
  { teacher: 'demo-formteacher', className: 'Form 2A', subject: 'Mathematics' },
  { teacher: 'demo-formteacher', className: 'Form 2B', subject: 'Mathematics' },
  { teacher: 'demo-formteacher', className: 'Form 3A', subject: 'Mathematics' },
  { teacher: 'demo-hod', className: 'Form 2A', subject: 'Biology' },
  { teacher: 'demo-hod', className: 'Form 3A', subject: 'Biology' },
  { teacher: 'demo-hod', className: 'Grade 12A', subject: 'Biology' },
  { teacher: 'demo-hod', className: 'Form 1A', subject: 'Chemistry' },
  { teacher: 'demo-teacher', className: 'Form 1A', subject: 'English' },
  { teacher: 'demo-teacher', className: 'Form 1B', subject: 'English' },
  { teacher: 'demo-teacher', className: 'Form 2A', subject: 'English' },
];

/** Form teachers: class → staff uid (demo-formteacher has Form 2A). */
export const DEMO_FORM_TEACHERS: Record<string, string> = {
  'Form 1A': 'demo-t06',
  'Form 1B': 'demo-t08',
  'Form 2A': 'demo-formteacher',
  'Form 2B': 'demo-t12',
  'Form 3A': 'demo-t14',
  'Form 3B': 'demo-t10',
  'Grade 12A': 'demo-t11',
  'Grade 12B': 'demo-t20',
};

export interface Staff { id: string; name: string; subjects: string[] }

/**
 * Who teaches each class subject: the fixed rows above first, then the
 * teacher of that subject with the fewest classes so far.
 */
export function allocateTeachers(staff: Staff[], classes: DemoClass[] = DEMO_CLASSES) {
  const load = new Map<string, number>(staff.map(s => [s.id, 0]));
  const out: Array<{ teacherId: string; className: string; subject: string }> = [];
  const taken = new Set<string>();
  for (const f of DEMO_FIXED_ALLOCATIONS) {
    if (!load.has(f.teacher)) continue;
    out.push({ teacherId: f.teacher, className: f.className, subject: f.subject });
    load.set(f.teacher, (load.get(f.teacher) ?? 0) + 1);
    taken.add(`${f.className}|${f.subject}`);
  }
  for (const c of classes) {
    for (const subject of c.subjects) {
      if (taken.has(`${c.name}|${subject}`)) continue;
      const able = staff.filter(s => s.subjects.includes(subject));
      if (!able.length) continue;
      able.sort((a, b) => (load.get(a.id)! - load.get(b.id)!) || a.id.localeCompare(b.id));
      const t = able[0];
      out.push({ teacherId: t.id, className: c.name, subject });
      load.set(t.id, load.get(t.id)! + 1);
    }
  }
  return out;
}

// ==================== LEARNERS ====================

const BOYS = ['Mwangala', 'Lubinda', 'Mubita', 'Sitali', 'Inonge', 'Kalaluka', 'Mukela', 'Namakando', 'Chanda', 'Bwalya', 'Mulenga', 'Kelvin', 'Brian', 'Joseph', 'Emmanuel', 'Daniel', 'Moses', 'Patrick', 'Chileshe', 'Mumba', 'Kondwani', 'Tiyamike', 'Mapalo', 'Musonda', 'Kabwe', 'Lweendo', 'Haggai', 'Nawa', 'Akapelwa', 'Sililo'];
const GIRLS = ['Mutinta', 'Natasha', 'Precious', 'Chipo', 'Mercy', 'Faith', 'Ruth', 'Agnes', 'Esther', 'Grace', 'Mwaka', 'Namukolo', 'Nalumino', 'Inambao', 'Mbuyu', 'Bupe', 'Thandiwe', 'Chisomo', 'Luyando', 'Mapenzi', 'Taonga', 'Mwila', 'Musonda', 'Monde', 'Mukelabai', 'Kasiya', 'Nosiku', 'Ireen', 'Sharon', 'Beatrice'];
const SURNAMES = ['Mubiana', 'Simasiku', 'Lungu', 'Banda', 'Phiri', 'Tembo', 'Mwanza', 'Chileshe', 'Mulenga', 'Sakala', 'Ngoma', 'Zulu', 'Musonda', 'Chanda', 'Siame', 'Akapelwa', 'Inambao', 'Kalaluka', 'Mukelabai', 'Nalumino', 'Mweemba', 'Hamoonga', 'Muyunda', 'Liswaniso', 'Mwiya', 'Kanyanga', 'Sinyama', 'Mutemwa', 'Nyambe', 'Imasiku', 'Kabwe', 'Mumba', 'Daka', 'Mbewe', 'Nkhoma', 'Hachinga'];
const PLACES = ['Sunrise Compound', 'Riverside', 'Market Area', 'Hospital Road', 'Mission Area', 'New Site', 'Airport Area', 'Boma'];
const SPONSORS = ['Self-sponsored', 'Self-sponsored', 'Self-sponsored', 'Self-sponsored', 'Self-sponsored', 'Self-sponsored', 'CDF', 'WISE'];
const GIRL_SPONSORS = ['KGS', 'CAMFED'];

export interface DemoLearner {
  fullName: string;
  gender: 'male' | 'female';
  dateOfBirth: string;
  address: string;
  guardian: string;
  guardianPhone: string;
  sponsor: string;
  dateOfFirstEntry: string;
  /** -2 … +2: how strong the learner is (drives marks). */
  ability: number;
}

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Learners for one class (same names each time for the same class). */
export function makeLearners(c: DemoClass, year: number, seed = 2026): DemoLearner[] {
  const rnd = makeRandom(seed * 31 + c.level * 7 + c.section.charCodeAt(0));
  const age = c.type === 'form' ? 13 + c.level : c.level + 6; // Form 1 ≈ 14, Grade 12 ≈ 18
  const seen = new Set<string>();
  const out: DemoLearner[] = [];
  let phone = 1000 + c.level * 97 + c.section.charCodeAt(0) * 3;
  while (out.length < c.size) {
    const gender: 'male' | 'female' = rnd.next() < 0.5 ? 'female' : 'male';
    const first = rnd.pick(gender === 'female' ? GIRLS : BOYS);
    const last = rnd.pick(SURNAMES);
    const fullName = `${first} ${last}`;
    if (seen.has(fullName)) continue;
    seen.add(fullName);
    const dob = new Date(year - age, rnd.int(0, 11), rnd.int(1, 28));
    const parentFirst = rnd.pick(rnd.next() < 0.5 ? GIRLS : BOYS);
    const sponsored = gender === 'female' && rnd.next() < 0.15 ? rnd.pick(GIRL_SPONSORS) : rnd.pick(SPONSORS);
    const entryYear = c.type === 'form' ? year - (c.level - 1) : year - (c.level - 10);
    phone += rnd.int(3, 17);
    out.push({
      fullName,
      gender,
      dateOfBirth: ymd(dob),
      address: `Plot ${rnd.int(10, 999)}, ${rnd.pick(PLACES)}`,
      guardian: `${parentFirst} ${last}`,
      // 0970 000 xxx: clearly made-up numbers (SMS are never sent in demo mode).
      guardianPhone: `+26097000${String(phone).slice(-4)}`,
      sponsor: sponsored,
      dateOfFirstEntry: `${entryYear}-01-12`,
      ability: Math.max(-2.2, Math.min(2.2, rnd.normal())),
    });
  }
  return out;
}

// ==================== TERMS AND EXAMS ====================

export type DemoExamType = 'week4' | 'week8' | 'endOfTerm';
export const EXAM_TOTALS: Record<DemoExamType, number> = { week4: 50, week8: 50, endOfTerm: 100 };
export const EXAM_LABEL: Record<DemoExamType, string> = { week4: 'Week 4 Test', week8: 'Week 8 Test', endOfTerm: 'End of Term Exam' };

export interface DemoTerm {
  term: TermName;
  year: number;
  info: AcademicTermInfo;
  dates: Record<DemoExamType, string>;
  /** Exams already written (dates before today): these get marks. */
  done: DemoExamType[];
  current: boolean;
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** The current term and the two before it, with exam dates and what is done. */
export function demoTerms(today = new Date()): DemoTerm[] {
  const cur = getCurrentAcademicTerm(today);
  const list: AcademicTermInfo[] = [cur];
  while (list.length < 3) list.unshift(getPreviousAcademicTerm(list[0]));
  return list.map(info => {
    const t = getAllTermsForYear(info.year).find(x => x.term === info.term) ?? info;
    const s = t.startDate;
    const dates: Record<DemoExamType, string> = {
      week4: ymd(addDays(s, 35)),
      week8: ymd(addDays(s, 63)),
      endOfTerm: ymd(addDays(s, 98)),
    };
    const todayYmd = ymd(today);
    const done = (Object.keys(dates) as DemoExamType[]).filter(k => dates[k] < todayYmd);
    return { term: info.term, year: info.year, info: t, dates, done, current: info.term === cur.term && info.year === cur.year };
  });
}

/** The class year (the current academic year). */
export const demoYear = (today = new Date()) => getCurrentAcademicTerm(today).year;

/**
 * A learner's mark. Ability, subject difficulty, a small improvement over the
 * year and some noise; about 1 in 80 is absent (-1).
 */
export function makeMark(
  rnd: Random,
  l: Pick<DemoLearner, 'ability'>,
  subject: string,
  exam: DemoExamType,
  termIndex: number,
  isExamClass: boolean
): number {
  const total = EXAM_TOTALS[exam];
  if (rnd.next() < 0.0125) return -1;
  const pct =
    56 + 13 * l.ability - (DIFFICULTY[subject] ?? 0) + termIndex * 1.5 + (isExamClass ? 3 : 0) +
    (exam === 'endOfTerm' ? -2 : 0) + rnd.normal() * 7;
  const clamped = Math.max(4, Math.min(98, pct));
  return Math.round((clamped / 100) * total);
}

// ==================== SBA ====================

/**
 * SBA task marks for one form: all tasks for earlier forms; for the current
 * form, the tasks done so far this year (about two thirds by Term 3).
 */
export function makeSbaTasks(
  rnd: Random,
  l: Pick<DemoLearner, 'ability'>,
  subject: string,
  taskMaxes: number[],
  doneCount: number
): Array<number | null> {
  return taskMaxes.map((max, i) => {
    if (i >= doneCount) return null;
    if (rnd.next() < 0.01) return -1;
    const pct = 60 + 12 * l.ability - (DIFFICULTY[subject] ?? 0) * 0.6 + rnd.normal() * 8;
    return Math.round(Math.max(0.1, Math.min(0.98, pct / 100)) * Math.floor(max));
  });
}

/** How many tasks of the CURRENT form are done by this term (Term 1 ⅓, Term 2 ⅔, Term 3 ⅚). */
export function tasksDoneThisYear(taskCount: number, term: TermName): number {
  const f = term === 'Term 1' ? 1 / 3 : term === 'Term 2' ? 2 / 3 : 5 / 6;
  return Math.max(1, Math.floor(taskCount * f));
}

// ==================== ATTENDANCE ====================

/** The last `n` school days (Mon–Fri) before today. */
export function lastSchoolDays(n: number, today = new Date()): string[] {
  const out: string[] = [];
  let d = addDays(today, -1);
  while (out.length < n) {
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) out.unshift(ymd(d));
    d = addDays(d, -1);
  }
  return out;
}

/** One learner's register mark for a day: mostly present, a few late/absent/excused. */
export function attendanceMark(rnd: Random, l: Pick<DemoLearner, 'ability'>): 'present' | 'absent' | 'late' | 'excused' {
  const r = rnd.next() - (l.ability < -1 ? 0.03 : 0);
  if (r < 0.035) return 'absent';
  if (r < 0.06) return 'late';
  if (r < 0.075) return 'excused';
  return 'present';
}

export { ymd as demoYmd };
