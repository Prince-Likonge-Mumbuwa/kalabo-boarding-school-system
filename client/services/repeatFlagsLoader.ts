// @/services/repeatFlagsLoader.ts — reads one year's results from Firestore
// and returns the learners who should repeat (rule in repeatFlags.ts).
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { findRepeaters, type RepeatFlag, type ResultRow } from './repeatFlags';

/** Reads every result of `year` and returns the learners who should repeat (only those). */
export async function loadRepeatFlags(year: number): Promise<Map<string, RepeatFlag>> {
  const snap = await getDocs(query(collection(db, 'results'), where('year', '==', year)));
  const rows: ResultRow[] = snap.docs.map(d => {
    const x = d.data();
    return { studentId: x.studentId, subjectId: x.subjectId, subjectName: x.subjectName, term: x.term, examType: x.examType, marks: x.marks, totalMarks: x.totalMarks, percentage: x.percentage };
  });
  const all = findRepeaters(rows);
  return new Map([...all].filter(([, f]) => f.shouldRepeat));
}
