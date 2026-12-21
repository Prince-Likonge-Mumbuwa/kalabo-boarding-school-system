// @/services/hostelService.ts — Firestore for boarding (rules in boardingPlan.ts).
//
//   hostels/{id}       { name, gender: 'male'|'female', beds, tutorTeacherId,
//                        tutorName, isActive, createdAt, updatedAt, updatedByName }
//                      read: signed-in users · write: admin (firestore.rules)
//   learners/{id}      boarding: 'boarder' | 'day', hostelId, hostelName
//                      (written by admin, admissions officers and form teachers;
//                      teachers may already update learners)
//
// Beds used are counted from the learners, not stored on the hostel.
import { addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, updateDoc, where, writeBatch } from '@/lib/auditedFirestore';
import { db } from '@/lib/firebase';
import { checkHostel, hostelOccupancy, hostelProblem, type Boarding, type BoardingLearner, type Hostel, type HostelGender, type HostelUse } from './boardingPlan';

export const HOSTELS = 'hostels';

export interface Actor { uid: string; name: string }

const toHostel = (id: string, x: any): Hostel => ({
  id,
  name: String(x.name ?? ''),
  gender: x.gender === 'female' ? 'female' : 'male',
  beds: Number(x.beds) || 0,
  tutorTeacherId: x.tutorTeacherId ?? null,
  tutorName: x.tutorName ?? null,
  isActive: x.isActive !== false,
});

export async function listHostels(): Promise<Hostel[]> {
  const snap = await getDocs(collection(db, HOSTELS));
  return snap.docs.map(d => toHostel(d.id, d.data())).sort((a, b) => a.gender.localeCompare(b.gender) || a.name.localeCompare(b.name));
}

/** Every active learner, with the fields boarding needs. */
export async function loadBoardingLearners(): Promise<BoardingLearner[]> {
  const snap = await getDocs(collection(db, 'learners'));
  return snap.docs
    .map(d => {
      const x = d.data();
      return {
        id: d.id,
        fullName: x.fullName || x.name || '',
        gender: x.gender ?? null,
        studentId: x.studentId ?? null,
        classId: x.classId ?? null,
        className: x.className ?? null,
        classType: x.classType ?? null,
        classLevel: typeof x.classLevel === 'number' ? x.classLevel : Number(x.classLevel) || null,
        status: x.status ?? null,
        boarding: x.boarding === 'boarder' || x.boarding === 'day' ? x.boarding : null,
        hostelId: x.hostelId ?? null,
      } as BoardingLearner;
    })
    .filter(l => !l.status || l.status === 'active');
}

/**
 * Hostels and their beds used, reading only the boarders of those hostels
 * (not every learner): used at each admission.
 */
export async function loadHostelUse(): Promise<{ hostels: Hostel[]; use: Map<string, HostelUse> }> {
  const hostels = await listHostels();
  const learners: BoardingLearner[] = [];
  const ids = hostels.map(h => h.id);
  for (let i = 0; i < ids.length; i += 30) {
    const snap = await getDocs(query(collection(db, 'learners'), where('hostelId', 'in', ids.slice(i, i + 30))));
    for (const d of snap.docs) {
      const x = d.data();
      learners.push({ id: d.id, fullName: x.fullName || '', gender: x.gender ?? null, status: x.status ?? null, boarding: x.boarding ?? null, hostelId: x.hostelId ?? null });
    }
  }
  return { hostels, use: hostelOccupancy(hostels, learners) };
}

export interface HostelInput {
  name: string;
  gender: HostelGender;
  beds: number;
  tutorTeacherId?: string | null;
  tutorName?: string | null;
}

/** Admin: create (no id) or update a hostel. Checks the name, sex and beds against the boarders in it. */
export async function saveHostel(input: HostelInput, by: Actor, id?: string): Promise<string> {
  const [hostels, learners] = await Promise.all([listHostels(), loadBoardingLearners()]);
  const used = id ? hostelOccupancy(hostels, learners).get(id)?.used ?? 0 : 0;
  const problems = checkHostel(input, hostels.filter(h => h.id !== id), used);
  const current = id ? hostels.find(h => h.id === id) : undefined;
  if (current && current.gender !== input.gender && used > 0) problems.push(`${used} boarders are in ${current.name}; move them before changing it from boys to girls or back.`);
  if (problems.length) throw new Error(problems[0]);
  const data = {
    name: input.name.trim(),
    gender: input.gender,
    beds: input.beds,
    tutorTeacherId: input.tutorTeacherId || null,
    tutorName: input.tutorName || null,
    updatedAt: serverTimestamp(),
    updatedBy: by.uid,
    updatedByName: by.name,
  };
  if (id) {
    await updateDoc(doc(db, HOSTELS, id), data);
    // Keep the name shown on learners in step when a hostel is renamed.
    if (current && current.name !== data.name) {
      const inIt = learners.filter(l => l.hostelId === id);
      for (let i = 0; i < inIt.length; i += 400) {
        const batch = writeBatch(db);
        for (const l of inIt.slice(i, i + 400)) batch.update(doc(db, 'learners', l.id), { hostelName: data.name, updatedAt: serverTimestamp() });
        await batch.commit();
      }
    }
    return id;
  }
  const ref = await addDoc(collection(db, HOSTELS), { ...data, isActive: true, createdAt: serverTimestamp(), createdBy: by.uid, createdByName: by.name });
  return ref.id;
}

/** Admin: close a hostel (no new boarders; the ones in it stay) or open it again. */
export async function setHostelActive(id: string, isActive: boolean, by: Actor): Promise<void> {
  await updateDoc(doc(db, HOSTELS, id), { isActive, updatedAt: serverTimestamp(), updatedBy: by.uid, updatedByName: by.name });
}

/** Admin: delete an empty hostel (one with boarders can only be closed). */
export async function deleteHostel(id: string): Promise<void> {
  const inIt = await getDocs(query(collection(db, 'learners'), where('hostelId', '==', id)));
  const active = inIt.docs.filter(d => { const s = d.data().status; return !s || s === 'active'; }).length;
  if (active > 0) throw new Error(`${active} boarders are in this hostel. Move them first, or close the hostel instead.`);
  await deleteDoc(doc(db, HOSTELS, id));
}

export interface BoardingChange {
  learnerId: string;
  boarding: Boarding | null;
  hostelId?: string | null;
}

/**
 * Saves boarder / day scholar / hostel for several learners at once (a class
 * list). Checks every hostel move against the beds free right now, so a full
 * hostel can't be overfilled.
 */
export async function saveBoardingChanges(changes: BoardingChange[]): Promise<number> {
  if (!changes.length) return 0;
  const [hostels, learners] = await Promise.all([listHostels(), loadBoardingLearners()]);
  const use = hostelOccupancy(hostels, learners);
  const byId = new Map(learners.map(l => [l.id, l]));
  // 1. Free the beds of learners leaving a hostel in this save (moved, or now day scholars).
  for (const c of changes) {
    const l = byId.get(c.learnerId);
    if (!l) throw new Error('A learner in the list is no longer active. Reload the page.');
    const leaves = l.boarding === 'boarder' && l.hostelId && (c.boarding !== 'boarder' || c.hostelId !== l.hostelId);
    if (leaves && use.has(l.hostelId!)) { const from = use.get(l.hostelId!)!; from.used--; from.free++; }
  }
  // 2. Book a bed for each learner going into a hostel, so the next one sees it taken.
  for (const c of changes) {
    const l = byId.get(c.learnerId)!;
    const stays = l.boarding === 'boarder' && c.hostelId === l.hostelId;
    if (c.boarding !== 'boarder' || !c.hostelId || stays) continue;
    const h = hostels.find(x => x.id === c.hostelId);
    const problem = hostelProblem(h, use, { gender: l.gender });
    if (problem) throw new Error(`${l.fullName}: ${problem}`);
    const to = use.get(c.hostelId)!; to.used++; to.free--;
  }
  for (let i = 0; i < changes.length; i += 400) {
    const batch = writeBatch(db);
    for (const c of changes.slice(i, i + 400)) {
      const h = c.boarding === 'boarder' && c.hostelId ? hostels.find(x => x.id === c.hostelId) : undefined;
      batch.update(doc(db, 'learners', c.learnerId), {
        boarding: c.boarding,
        hostelId: h ? h.id : null,
        hostelName: h ? h.name : null,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }
  return changes.length;
}
