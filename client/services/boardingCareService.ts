// @/services/boardingCareService.ts — Firestore for looking after boarders
// (rules and record shapes in boardingCare.ts).
//
//   staff_roles/{uid}__boarding-master      Boarding Master (admin assigns)
//   staff_roles/{uid}__boarding-assistant   Assistant Boarding Master (admin assigns)
//   hostels/{hostelId}/bed_checks/{id}      bed checks
//   hostels/{hostelId}/leave/{id}           sick bay and exeats
//   hostels/{hostelId}/welfare_notes/{id}   private welfare notes and guidance referrals
// (Kept under each hostel so the security rules can tell whether the user is
// that hostel's tutor.)
//   learners/{id}.bedNumber                 bed number in the hostel
// Who may read/write each one: firestore.rules ("BOARDING CARE").
import {
  addDoc, collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from '@/lib/auditedFirestore';
import { db } from '@/lib/firebase';
import { smsService } from '@/services/smsService';
import {
  BOARDING_ASSISTANT_ROLE, BOARDING_MASTER_ROLE, checkLeave, checkWelfareNote, finishProblem, SMS_MAX, startEntries, awayNow,
  type BedCheck, type BedEntry, type BoardingAccess, type BoardingLeave, type LeaveKind, type WelfareCategory, type WelfareNote,
} from './boardingCare';

export interface Actor { uid: string; name: string; role?: string }
const STAFF_ROLES = 'staff_roles';
const sub = (hostelId: string, name: 'bed_checks' | 'leave' | 'welfare_notes') => collection(db, `hostels/${hostelId}/${name}`);
const allHostelIds = async () => (await getDocs(collection(db, 'hostels'))).docs.map(d => d.id);

// ==================== ROLES ====================

type BoardingRoleName = typeof BOARDING_MASTER_ROLE | typeof BOARDING_ASSISTANT_ROLE;
const roleDocId = (teacherId: string, role: BoardingRoleName) => `${teacherId}__${role}`;

export interface BoardingRole { id: string; teacherId: string; teacherName: string; status: 'active' | 'ended'; startDate?: Date }

const toDate = (v: any): Date | undefined => (v?.toDate ? v.toDate() : v ? new Date(v) : undefined);

async function listRole(role: BoardingRoleName): Promise<BoardingRole[]> {
  const snap = await getDocs(query(collection(db, STAFF_ROLES), where('role', '==', role)));
  return snap.docs.map(d => {
    const x = d.data();
    return { id: d.id, teacherId: x.teacherId, teacherName: x.teacherName || '', status: x.status === 'active' ? 'active' : 'ended', startDate: toDate(x.startDate) } as BoardingRole;
  });
}

async function assignRole(role: BoardingRoleName, teacher: { id: string; name: string; email?: string }, by: Actor): Promise<void> {
  // One Boarding Master (and one Assistant) at a time: end the previous one first.
  for (const r of await listRole(role)) if (r.status === 'active' && r.teacherId !== teacher.id) await endRole(role, r.teacherId, by);
  const ref = doc(db, STAFF_ROLES, roleDocId(teacher.id, role));
  const snap = await getDoc(ref);
  const history = (snap.exists() ? snap.data()?.history : null) ?? [];
  await setDoc(ref, {
    teacherId: teacher.id, teacherName: teacher.name, teacherEmail: teacher.email ?? null, role, status: 'active',
    startDate: new Date(), endDate: null, assignedBy: by.uid, assignedByName: by.name,
    history: [...history, { action: 'assigned', at: new Date().toISOString(), byName: by.name }],
    updatedAt: serverTimestamp(),
  });
}

async function endRole(role: BoardingRoleName, teacherId: string, by: Actor): Promise<void> {
  const ref = doc(db, STAFF_ROLES, roleDocId(teacherId, role));
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const history = snap.data()?.history ?? [];
  await updateDoc(ref, { status: 'ended', endDate: new Date(), history: [...history, { action: 'ended', at: new Date().toISOString(), byName: by.name }], updatedAt: serverTimestamp() });
}

async function hasRole(role: BoardingRoleName, teacherId: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, STAFF_ROLES, roleDocId(teacherId, role)));
    return snap.exists() && snap.data()?.status === 'active';
  } catch {
    return false;
  }
}

export const listBoardingMasters = () => listRole(BOARDING_MASTER_ROLE);
export const assignBoardingMaster = (t: { id: string; name: string; email?: string }, by: Actor) => assignRole(BOARDING_MASTER_ROLE, t, by);
export const endBoardingMaster = (teacherId: string, by: Actor) => endRole(BOARDING_MASTER_ROLE, teacherId, by);
export const listBoardingAssistants = () => listRole(BOARDING_ASSISTANT_ROLE);
export const assignBoardingAssistant = (t: { id: string; name: string; email?: string }, by: Actor) => assignRole(BOARDING_ASSISTANT_ROLE, t, by);
export const endBoardingAssistant = (teacherId: string, by: Actor) => endRole(BOARDING_ASSISTANT_ROLE, teacherId, by);

/** What the signed-in user may do in boarding. */
export async function getBoardingAccess(uid: string | undefined, isAdmin: boolean): Promise<BoardingAccess> {
  if (!uid) return { isAdmin: false, isMaster: false, isAssistant: false, tutorOf: [] };
  const [isMaster, isAssistant, tutored] = await Promise.all([
    isAdmin ? Promise.resolve(false) : hasRole(BOARDING_MASTER_ROLE, uid),
    isAdmin ? Promise.resolve(false) : hasRole(BOARDING_ASSISTANT_ROLE, uid),
    getDocs(query(collection(db, 'hostels'), where('tutorTeacherId', '==', uid))).catch(() => null),
  ]);
  return { isAdmin, isMaster, isAssistant, tutorOf: tutored ? tutored.docs.map(d => d.id) : [] };
}

// ==================== BOARDERS ====================

export interface Boarder {
  id: string;
  fullName: string;
  studentId?: string | null;
  gender?: string | null;
  className?: string | null;
  classId?: string | null;
  hostelId: string;
  bedNumber?: string | null;
  guardian?: string | null;
  guardianPhone?: string | null;
  sponsor?: string | null;
  medicalNotes?: string | null;
  allergies?: string[];
}

/** The active boarders of one hostel. */
export async function loadHostelBoarders(hostelId: string): Promise<Boarder[]> {
  const snap = await getDocs(query(collection(db, 'learners'), where('hostelId', '==', hostelId)));
  return snap.docs
    .map(d => {
      const x = d.data();
      return {
        id: d.id, fullName: x.fullName || x.name || '', studentId: x.studentId ?? null, gender: x.gender ?? null, className: x.className ?? null,
        classId: x.classId ?? null, hostelId, bedNumber: x.bedNumber ?? null, guardian: x.guardian ?? null, guardianPhone: x.guardianPhone ?? x.parentPhone ?? null,
        sponsor: x.sponsor ?? null, medicalNotes: x.medicalNotes ?? null, allergies: Array.isArray(x.allergies) ? x.allergies : [],
        _status: x.status, _boarding: x.boarding,
      } as Boarder & { _status?: string; _boarding?: string };
    })
    .filter(b => (!b._status || b._status === 'active') && b._boarding === 'boarder')
    .map(({ _status: _s, _boarding: _b, ...b }) => b);
}

/** Saves bed numbers (learnerId → number, '' to clear). */
export async function saveBedNumbers(changes: Record<string, string>): Promise<void> {
  const ids = Object.keys(changes);
  for (let i = 0; i < ids.length; i += 400) {
    const batch = writeBatch(db);
    for (const id of ids.slice(i, i + 400)) batch.update(doc(db, 'learners', id), { bedNumber: changes[id].trim() || null, updatedAt: serverTimestamp() });
    await batch.commit();
  }
}

// ==================== SICK BAY AND EXEATS ====================

const toLeave = (id: string, x: any): BoardingLeave => ({
  id, learnerId: x.learnerId, learnerName: x.learnerName || '', hostelId: x.hostelId, kind: x.kind === 'exeat' ? 'exeat' : 'sickbay',
  from: x.from, until: x.until ?? null, reason: x.reason ?? null, byName: x.byName || '', returnedAt: x.returnedAt ?? null, returnedByName: x.returnedByName ?? null,
});

/** Sick bay / exeats of one hostel, or of every hostel (only those not back yet). */
export async function listLeave(hostelId?: string): Promise<BoardingLeave[]> {
  const ids = hostelId ? [hostelId] : await allHostelIds();
  // Every hostel at the same time (not one after another).
  const snaps = await Promise.all(ids.map(id => getDocs(hostelId ? sub(id, 'leave') : query(sub(id, 'leave'), where('returnedAt', '==', null)))));
  const out = snaps.flatMap((snap, k) => snap.docs.map(d => toLeave(d.id, { ...d.data(), hostelId: ids[k] })));
  return out.sort((a, b) => b.from.localeCompare(a.from));
}

export async function addLeave(
  input: { learner: Pick<Boarder, 'id' | 'fullName' | 'hostelId'>; kind: LeaveKind; from: string; until?: string | null; reason?: string | null },
  by: Actor,
): Promise<void> {
  const problems = checkLeave({ kind: input.kind, from: input.from, until: input.until, reason: input.reason });
  if (problems.length) throw new Error(problems[0]);
  const open = (await listLeave(input.learner.hostelId)).find(l => l.learnerId === input.learner.id && !l.returnedAt);
  if (open) throw new Error(`${input.learner.fullName} is already marked ${open.kind === 'exeat' ? 'on exeat' : 'in the sick bay'}. Mark them back first.`);
  await addDoc(sub(input.learner.hostelId, 'leave'), {
    learnerId: input.learner.id, learnerName: input.learner.fullName, hostelId: input.learner.hostelId, kind: input.kind,
    from: input.from, until: input.until || null, reason: input.reason?.trim() || null,
    byUid: by.uid, byName: by.name, returnedAt: null, returnedByName: null, createdAt: serverTimestamp(),
  });
}

export async function markReturned(leave: Pick<BoardingLeave, 'id' | 'hostelId'>, by: Actor): Promise<void> {
  await updateDoc(doc(sub(leave.hostelId, 'leave'), leave.id), { returnedAt: new Date().toISOString(), returnedBy: by.uid, returnedByName: by.name, updatedAt: serverTimestamp() });
}

// ==================== BED CHECKS ====================

const toCheck = (id: string, x: any): BedCheck => ({
  id, hostelId: x.hostelId, hostelName: x.hostelName || '', startedAt: x.startedAt, finishedAt: x.finishedAt ?? null,
  byUid: x.byUid, byName: x.byName || '', byRole: x.byRole || '', status: x.status === 'done' ? 'done' : 'open',
  entries: x.entries ?? {}, names: x.names ?? {},
});

/** Bed checks of one hostel, or of every hostel since a date (Boarding Master), newest first. */
export async function listBedChecks(opts: { hostelId?: string; sinceIso?: string } = {}): Promise<BedCheck[]> {
  const ids = opts.hostelId ? [opts.hostelId] : await allHostelIds();
  const since = opts.sinceIso ?? new Date(Date.now() - 30 * 86_400_000).toISOString();
  const snaps = await Promise.all(ids.map(id => getDocs(opts.hostelId ? sub(id, 'bed_checks') : query(sub(id, 'bed_checks'), where('startedAt', '>=', since)))));
  const out = snaps.flatMap((snap, k) => snap.docs.map(d => toCheck(d.id, { ...d.data(), hostelId: ids[k] })));
  return out.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

/** Starts a random bed check: every boarder listed, those in sick bay / on exeat already Excused. */
export async function startBedCheck(hostel: { id: string; name: string }, boarders: Boarder[], leave: BoardingLeave[], by: Actor): Promise<string> {
  if (!boarders.length) throw new Error(`${hostel.name} has no boarders to check.`);
  const open = (await listBedChecks({ hostelId: hostel.id })).find(c => c.status === 'open');
  if (open) return open.id; // carry on with the unfinished one
  const now = new Date();
  const names: Record<string, string> = {};
  for (const b of boarders) names[b.id] = b.fullName;
  const ref = await addDoc(sub(hostel.id, 'bed_checks'), {
    hostelId: hostel.id, hostelName: hostel.name, startedAt: now.toISOString(), finishedAt: null,
    byUid: by.uid, byName: by.name, byRole: by.role || '', status: 'open',
    entries: startEntries(boarders.map(b => b.id), awayNow(leave, now)), names, createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getBedCheck(hostelId: string, id: string): Promise<BedCheck | null> {
  const snap = await getDoc(doc(sub(hostelId, 'bed_checks'), id));
  return snap.exists() ? toCheck(snap.id, { ...snap.data(), hostelId }) : null;
}

/** Saves the marks so far (the check can be carried on later, e.g. on another phone). */
export async function saveBedCheckEntries(check: Pick<BedCheck, 'id' | 'hostelId'>, entries: Record<string, BedEntry>): Promise<void> {
  await updateDoc(doc(sub(check.hostelId, 'bed_checks'), check.id), { entries, updatedAt: serverTimestamp() });
}

export async function finishBedCheck(check: BedCheck, entries: Record<string, BedEntry>): Promise<void> {
  const problem = finishProblem({ entries, names: check.names });
  if (problem) throw new Error(problem);
  await updateDoc(doc(sub(check.hostelId, 'bed_checks'), check.id), { entries, status: 'done', finishedAt: new Date().toISOString(), updatedAt: serverTimestamp() });
}

/** After a check: what happened to an absent boarder (found or not). */
export async function recordFollowUp(check: Pick<BedCheck, 'id' | 'hostelId'>, learnerId: string, followUp: string, found: boolean): Promise<void> {
  const fresh = await getBedCheck(check.hostelId, check.id);
  const e = fresh?.entries[learnerId];
  if (!fresh || !e || e.status !== 'absent') throw new Error('Only an absent boarder can be followed up.');
  const entries = { ...fresh.entries, [learnerId]: { ...e, followUp: followUp.trim() || null, found } };
  await updateDoc(doc(sub(check.hostelId, 'bed_checks'), check.id), { entries, updatedAt: serverTimestamp() });
}

// ==================== WELFARE NOTES ====================

const toNote = (id: string, x: any): WelfareNote => ({
  id, learnerId: x.learnerId, learnerName: x.learnerName || '', hostelId: x.hostelId, category: x.category, text: x.text || '',
  at: x.at, byUid: x.byUid, byName: x.byName || '',
});

/** Notes of one hostel (newest first). */
export async function listWelfareNotes(hostelId: string): Promise<WelfareNote[]> {
  const snap = await getDocs(sub(hostelId, 'welfare_notes'));
  return snap.docs.map(d => toNote(d.id, { ...d.data(), hostelId })).sort((a, b) => b.at.localeCompare(a.at));
}

/** Referrals to guidance from every hostel (guidance officers, admin, Boarding Master). */
export async function listReferrals(): Promise<WelfareNote[]> {
  const ids = await allHostelIds();
  const snaps = await Promise.all(ids.map(id => getDocs(query(sub(id, 'welfare_notes'), where('category', '==', 'referral')))));
  const out = snaps.flatMap((snap, k) => snap.docs.map(d => toNote(d.id, { ...d.data(), hostelId: ids[k] })));
  return out.sort((a, b) => b.at.localeCompare(a.at));
}

export async function addWelfareNote(input: { learner: Pick<Boarder, 'id' | 'fullName' | 'hostelId'>; category: WelfareCategory; text: string }, by: Actor): Promise<void> {
  const problems = checkWelfareNote(input);
  if (problems.length) throw new Error(problems[0]);
  await addDoc(sub(input.learner.hostelId, 'welfare_notes'), {
    learnerId: input.learner.id, learnerName: input.learner.fullName, hostelId: input.learner.hostelId,
    category: input.category, text: input.text.trim(), at: new Date().toISOString(), byUid: by.uid, byName: by.name, createdAt: serverTimestamp(),
  });
}

// ==================== GUARDIAN SMS ====================

/** One SMS to a boarder's guardian (the SMS server checks the sender is boarding staff for that hostel). */
export async function sendGuardianSms(learnerId: string, message: string, by: Actor): Promise<{ sent: number; reason?: string }> {
  const text = message.trim();
  if (!text) throw new Error('Write the message.');
  if (text.length > SMS_MAX) throw new Error(`Keep the message under ${SMS_MAX} characters.`);
  const r = await smsService.sendAnnouncement({ message: text, target: { type: 'student', studentId: learnerId }, senderName: by.name, senderUid: by.uid });
  return { sent: r.sent, reason: r.failedList?.[0]?.reason };
}
