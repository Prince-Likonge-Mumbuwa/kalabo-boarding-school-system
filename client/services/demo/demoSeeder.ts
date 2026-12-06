// @/services/demo/demoSeeder.ts — fills the demo database with the demo school.
//
// Runs in the browser, in DEMO MODE only, signed in as an admin, right after
// the Cloud Function `demoSetup` has emptied the demo database and created
// the demo staff (see Admin → Demo mode).
//
// Everything is saved through the app's own services (the same code the
// screens use), so the records look exactly like ones a school types in:
//   SBA set-up, sponsors → departments and HoDs → exam set-up per term →
//   classes → learners → who teaches what (form teachers too) → marks for
//   every test written so far → SBA tasks → daily registers (last 3 weeks).
// What is made up (names, marks…) comes from demoPlan.ts.

import { collection, doc, getDocs, query, serverTimestamp, setDoc, where } from '@/lib/auditedFirestore';
import { db } from '@/lib/firebase';
import { DEMO_MODE } from '@/lib/demoMode';
import { classService, learnerService, teacherService } from '@/services/schoolService';
import { resultsService, normalizeSubjectName } from '@/services/resultsService';
import { examConfigService } from '@/services/examConfigService';
import { sbaService } from '@/services/sbaService';
import { attendanceService } from '@/services/attendanceService';
import { assignHod, setDepartmentSubjects } from '@/services/departmentService';
import { saveSponsorList } from '@/services/sponsorListService';
import { defaultSponsorList } from '@/services/guidancePlan';
import { examYearFor, formsUpTo, taskMaxes } from '@/services/sbaTransfer';
import type { SbaForm } from '@/types/sba';
import {
  DEMO_CLASSES,
  DEMO_DEPARTMENT_SUBJECTS,
  DEMO_FORM_TEACHERS,
  DEMO_HODS,
  EXAM_LABEL,
  EXAM_TOTALS,
  allocateTeachers,
  attendanceMark,
  demoTerms,
  demoYear,
  lastSchoolDays,
  makeLearners,
  makeMark,
  makeRandom,
  makeSbaTasks,
  tasksDoneThisYear,
  type DemoClass,
  type DemoExamType,
  type DemoLearner,
} from './demoPlan';

export interface SeedProgress {
  step: string;
  done: number;
  total: number;
}

export interface SeedSummary {
  classes: number;
  learners: number;
  teachers: number;
  assignments: number;
  resultSheets: number;
  sbaSheets: number;
  registers: number;
}

type Actor = { uid: string; name: string };

/** Run tasks a few at a time (faster than one by one, gentle on Firestore). */
async function pool<T>(items: T[], size: number, fn: (x: T) => Promise<void>, tick: () => void) {
  let i = 0;
  const worker = async () => {
    while (i < items.length) {
      const x = items[i++];
      await fn(x);
      tick();
    }
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
}

/**
 * Load the demo school. `onProgress` is called after each piece of work.
 * Refuses to run outside demo mode, or when the demo school already has
 * classes (reset it first).
 */
export async function seedDemoSchool(
  actor: Actor,
  onProgress: (p: SeedProgress) => void = () => {},
  today = new Date()
): Promise<SeedSummary> {
  if (!DEMO_MODE) throw new Error('Demo data can only be loaded in demo mode.');

  const existing = await getDocs(collection(db, 'classes'));
  if (!existing.empty) throw new Error('The demo school already has data. Use "Reset demo data" to start again.');

  const year = demoYear(today);
  const terms = demoTerms(today);
  const currentTerm = terms[terms.length - 1];

  // ---- What there is to do (for the progress bar) ----
  const staffSnap = await getDocs(query(collection(db, 'users'), where('userType', '==', 'teacher')));
  const staff = staffSnap.docs.map(d => ({
    id: d.id,
    name: (d.data().fullName as string) || 'Teacher',
    subjects: (d.data().subjects as string[]) || [],
    departments: (d.data().departments as string[]) || [],
  }));
  if (!staff.length) throw new Error('The demo staff are missing. Use "Reset demo data" first.');
  const staffById = new Map(staff.map(s => [s.id, s]));
  const allocations = allocateTeachers(staff);

  const sheets: Array<{ c: DemoClass; subject: string; termIdx: number; exam: DemoExamType }> = [];
  terms.forEach((t, termIdx) =>
    DEMO_CLASSES.forEach(c => c.subjects.forEach(subject => t.done.forEach(exam => sheets.push({ c, subject, termIdx, exam }))))
  );
  const sbaJobs = DEMO_CLASSES.filter(c => c.type === 'form').flatMap(c => c.subjects.map(subject => ({ c, subject })));
  const days = lastSchoolDays(15, today);

  const total =
    6 + Object.keys(DEMO_DEPARTMENT_SUBJECTS).length + Object.keys(DEMO_HODS).length + terms.length +
    DEMO_CLASSES.length * 2 + allocations.length + DEMO_CLASSES.length + sheets.length + sbaJobs.length + DEMO_CLASSES.length;
  let done = 0;
  let step = 'Starting';
  const tick = (label?: string) => {
    if (label) step = label;
    done++;
    onProgress({ step, done: Math.min(done, total), total });
  };

  // ---- Set-up ----
  tick('SBA set-up');
  await sbaService.seedSbaConfigs(true);
  tick('Sponsors');
  await saveSponsorList(defaultSponsorList(), actor);

  for (const [dept, subjects] of Object.entries(DEMO_DEPARTMENT_SUBJECTS)) {
    await setDepartmentSubjects(dept, subjects.map(s => normalizeSubjectName(s)), actor);
    tick('Departments');
  }
  for (const [uid, dept] of Object.entries(DEMO_HODS)) {
    const t = staffById.get(uid);
    if (t) await assignHod({ id: t.id, name: t.name, departments: t.departments }, dept, actor);
    tick('Heads of department');
  }

  for (const t of terms) {
    const dl = (k: DemoExamType) => {
      // Past tests get no deadline (their marks were "entered on time" long ago).
      if (t.done.includes(k)) return null;
      const d = new Date(t.dates[k]);
      d.setDate(d.getDate() + 7);
      return d.toISOString().slice(0, 10);
    };
    await examConfigService.createConfig({
      term: t.term,
      year: t.year,
      examTypes: { week4: true, week8: true, endOfTerm: true },
      week4Date: t.dates.week4,
      week8Date: t.dates.week8,
      endOfTermDate: t.dates.endOfTerm,
      week4Deadline: dl('week4'),
      week8Deadline: dl('week8'),
      endOfTermDeadline: dl('endOfTerm'),
      week4TotalMarks: EXAM_TOTALS.week4,
      week8TotalMarks: EXAM_TOTALS.week8,
      endOfTermTotalMarks: EXAM_TOTALS.endOfTerm,
      isActive: true,
      createdBy: actor.uid,
    } as any);
    tick('Exam set-up');
  }

  // ---- Classes and learners ----
  const classIds = new Map<string, string>();
  for (const c of DEMO_CLASSES) {
    const id = await classService.createClass({ name: c.name, year, type: c.type, level: c.level, section: c.section });
    classIds.set(c.name, id);
    tick('Classes');
  }

  type Enrolled = DemoLearner & { id: string };
  const enrolled = new Map<string, Enrolled[]>();
  for (const c of DEMO_CLASSES) {
    const plan = makeLearners(c, year);
    const classId = classIds.get(c.name)!;
    const res = await learnerService.bulkImportLearners(
      classId,
      plan.map(l => ({
        fullName: l.fullName,
        gender: l.gender,
        dateOfBirth: l.dateOfBirth,
        address: l.address,
        guardian: l.guardian,
        guardianPhone: l.guardianPhone,
        sponsor: l.sponsor,
        dateOfFirstEntry: l.dateOfFirstEntry,
      }))
    );
    if (res.failed) throw new Error(`Learners for ${c.name}: ${res.errors.slice(0, 2).join('; ')}`);
    const saved = await learnerService.getLearnersByClass(classId);
    const byName = new Map(plan.map(l => [l.fullName, l]));
    enrolled.set(
      c.name,
      saved.map(s => ({ ...(byName.get(s.fullName || (s as any).name) ?? plan[0]), id: s.id, fullName: s.fullName || (s as any).name }))
    );
    tick('Learners');
  }

  // ---- Who teaches what ----
  const teacherOf = new Map<string, { id: string; name: string }>();
  for (const a of allocations) {
    await teacherService.assignTeacherToClass(a.teacherId, classIds.get(a.className)!, a.subject);
    teacherOf.set(`${a.className}|${a.subject}`, { id: a.teacherId, name: staffById.get(a.teacherId)?.name ?? 'Teacher' });
    tick('Teaching allocations');
  }
  for (const c of DEMO_CLASSES) {
    const ft = DEMO_FORM_TEACHERS[c.name];
    if (ft && staffById.has(ft)) await teacherService.assignFormTeacherOnly(ft, classIds.get(c.name)!);
    tick('Form teachers');
  }

  // ---- Marks ----
  await pool(sheets, 5, async ({ c, subject, termIdx, exam }) => {
    const t = terms[termIdx];
    const teacher = teacherOf.get(`${c.name}|${subject}`);
    if (!teacher) return;
    const rnd = makeRandom(termIdx * 1000 + c.name.length * 97 + subject.length * 13 + exam.length + c.section.charCodeAt(0));
    const learners = enrolled.get(c.name)!;
    await resultsService.saveClassResults(
      {
        classId: classIds.get(c.name)!,
        className: c.name,
        subjectId: subject,
        subjectName: subject,
        teacherId: teacher.id,
        teacherName: teacher.name,
        examType: exam,
        examName: `${EXAM_LABEL[exam]} - ${subject}`,
        term: t.term,
        year: t.year,
        totalMarks: EXAM_TOTALS[exam],
        results: learners.map(l => ({
          studentId: l.id,
          studentName: l.fullName,
          marks: makeMark(rnd, l, subject, exam, termIdx, c.type === 'grade'),
        })),
      },
      { overwrite: true }
    );
  }, () => tick('Marks (tests and exams)'));

  // ---- SBA ----
  let sbaSheets = 0;
  await pool(sbaJobs, 4, async ({ c, subject }) => {
    const cfg = await sbaService.resolveConfig(subject);
    const teacher = teacherOf.get(`${c.name}|${subject}`);
    if (!cfg || !teacher) return;
    const rnd = makeRandom(c.level * 7919 + subject.length * 31 + c.section.charCodeAt(0));
    const forms = formsUpTo(c.level).filter(f => cfg.sbaForms.includes(f));
    if (!forms.length) return;
    const currentForm = `form${Math.min(3, c.level)}` as SbaForm;
    const learners = enrolled.get(c.name)!;
    await sbaService.saveSbaMarks({
      classId: classIds.get(c.name)!,
      className: c.name,
      subjectId: normalizeSubjectName(subject),
      subjectName: cfg.subjectName,
      subjectCode: cfg.subjectCode,
      teacherId: teacher.id,
      teacherName: teacher.name,
      examYear: examYearFor(c.level, year),
      overwrite: true,
      students: learners.map(l => {
        const row: Record<string, unknown> = { studentId: l.id, studentName: l.fullName };
        for (const f of forms) {
          const maxes = taskMaxes(cfg, f);
          const doneCount = f === currentForm ? tasksDoneThisYear(maxes.length, currentTerm.term) : maxes.length;
          row[`${f}Tasks`] = makeSbaTasks(rnd, l, subject, maxes, doneCount);
        }
        return row as any;
      }),
    });
    sbaSheets++;
  }, () => tick('SBA tasks'));

  // ---- Attendance: daily registers ----
  let registers = 0;
  for (const c of DEMO_CLASSES) {
    const ft = staffById.get(DEMO_FORM_TEACHERS[c.name]);
    const marker = ft ? { uid: ft.id, name: ft.name } : actor;
    const rnd = makeRandom(c.level * 104729 + c.section.charCodeAt(0));
    const learners = enrolled.get(c.name)!;
    const inputs = days.map(date => {
      const roster: Record<string, 'present' | 'absent' | 'late' | 'excused'> = {};
      const excuseReasons: Record<string, string> = {};
      for (const l of learners) {
        const m = attendanceMark(rnd, l);
        roster[l.id] = m;
        if (m === 'excused') excuseReasons[l.id] = rnd.pick(['Sick', 'Hospital visit', 'Family matter']);
      }
      return {
        classId: classIds.get(c.name)!,
        className: c.name,
        date,
        kind: 'daily' as const,
        roster,
        excuseReasons,
        markedBy: marker.uid,
        markedByName: marker.name,
      };
    });
    await attendanceService.markSessions(inputs);
    registers += inputs.length;
    tick('Attendance registers');
  }

  // ---- Done ----
  const learnerCount = [...enrolled.values()].reduce((n, l) => n + l.length, 0);
  const summary: SeedSummary = {
    classes: DEMO_CLASSES.length,
    learners: learnerCount,
    teachers: staff.length,
    assignments: allocations.length,
    resultSheets: sheets.length,
    sbaSheets,
    registers,
  };
  await setDoc(doc(db, 'system', 'demo'), { state: 'ready', seededAt: serverTimestamp(), seededBy: actor.name, summary }, { merge: true });
  tick('Finished');
  onProgress({ step: 'Finished', done: total, total });
  return summary;
}
