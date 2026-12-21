// @/services/boardingCare.ts — the rules for looking after boarders.
//
// WHO DOES WHAT
//   Hostel tutor          (hostels/{id}.tutorTeacherId) their own hostel(s):
//                         boarders, bed numbers, bed checks, sick bay, exeats,
//                         welfare notes, guidance referrals, SMS to guardians.
//   Boarding Master       (staff_roles/{uid}__boarding-master) all hostels, all of
//                         the above, plus adding/editing hostels and tutors, and
//                         the alerts (missing at bed check, overdue exeats).
//   Assistant Boarding    (staff_roles/{uid}__boarding-assistant) the same as the
//   Master                Boarding Master, except adding/editing/deleting hostels.
//   Admin                 everything; assigns the Boarding Master and Assistant.
//   Guidance officers     read welfare notes and referrals (to follow learners up).
//
// RECORDS
//   bed_checks/{id}       one random bed check of one hostel: when, who, and each
//                         boarder In bed / Absent / Excused (+ what happened to the absent).
//   boarding_leave/{id}   a boarder in SICK BAY or away on an EXEAT (leave out),
//                         from when, expected back, returned. While away they are
//                         Excused in bed checks; an exeat not back on time is overdue.
//   welfare_notes/{id}    private notes on a boarder (health, homesick, bullying,
//                         discipline, property, other) and referrals to guidance.
//
// No Firebase here, so it can be tested on its own (boardingCare.spec.ts).
// Firestore: services/boardingCareService.ts.

export const BOARDING_MASTER_ROLE = 'boarding-master';
export const BOARDING_ASSISTANT_ROLE = 'boarding-assistant';

export interface BoardingAccess {
  isAdmin: boolean;
  isMaster: boolean;
  isAssistant: boolean;
  /** Hostels the user is tutor of. */
  tutorOf: string[];
}

/** Sees and works in every hostel. */
export const coversAllHostels = (a: BoardingAccess) => a.isAdmin || a.isMaster || a.isAssistant;
/** May add, edit and delete hostels (and set their tutors). */
export const mayManageHostels = (a: BoardingAccess) => a.isAdmin || a.isMaster;
/** Has any boarding duty at all (shows the menu item). */
export const hasBoardingDuty = (a: BoardingAccess) => coversAllHostels(a) || a.tutorOf.length > 0;
/** May work in this hostel (bed checks, notes, leave, SMS). */
export const mayWorkIn = (a: BoardingAccess, hostelId: string | null | undefined) =>
  !!hostelId && (coversAllHostels(a) || a.tutorOf.includes(hostelId));

export const roleTitle = (a: BoardingAccess): string =>
  a.isAdmin ? 'Admin' : a.isMaster ? 'Boarding Master' : a.isAssistant ? 'Assistant Boarding Master' : a.tutorOf.length ? 'Hostel tutor' : '';

// ==================== SICK BAY AND EXEATS ====================

export type LeaveKind = 'sickbay' | 'exeat';

export interface BoardingLeave {
  id: string;
  learnerId: string;
  learnerName: string;
  hostelId: string;
  kind: LeaveKind;
  /** When the learner went (ISO date-time). */
  from: string;
  /** Exeats: when they should be back (ISO date-time). Sick bay: optional. */
  until?: string | null;
  reason?: string | null;
  /** Who allowed it (exeat) / who took them (sick bay). */
  byName: string;
  /** Set when the learner is back. */
  returnedAt?: string | null;
  returnedByName?: string | null;
}

export const LEAVE_LABEL: Record<LeaveKind, string> = { sickbay: 'Sick bay', exeat: 'Exeat' };

/** Not back yet. */
export const isAway = (l: BoardingLeave) => !l.returnedAt;

/** An exeat not back by its return time. */
export const isOverdue = (l: BoardingLeave, now: Date) =>
  l.kind === 'exeat' && isAway(l) && !!l.until && new Date(l.until).getTime() < now.getTime();

/** Learners away now (sick bay or exeat), learnerId → the leave. */
export function awayNow(leave: BoardingLeave[], now: Date): Map<string, BoardingLeave> {
  const out = new Map<string, BoardingLeave>();
  for (const l of leave) {
    if (!isAway(l)) continue;
    if (new Date(l.from).getTime() > now.getTime()) continue; // starts later
    out.set(l.learnerId, l);
  }
  return out;
}

/** Checks a sick bay / exeat before saving. */
export function checkLeave(input: { kind?: string; from: string; until?: string | null; reason?: string | null }): string[] {
  const p: string[] = [];
  if (input.kind !== 'sickbay' && input.kind !== 'exeat') p.push('Choose sick bay or exeat.');
  const from = Date.parse(input.from);
  if (!Number.isFinite(from)) p.push('Enter when the learner went.');
  if (input.kind === 'exeat') {
    const until = Date.parse(input.until ?? '');
    if (!Number.isFinite(until)) p.push('Enter when the learner must be back.');
    else if (Number.isFinite(from) && until <= from) p.push('The return time must be after the time they leave.');
    if (!input.reason?.trim()) p.push('Give the reason for the exeat.');
  }
  return p;
}

// ==================== BED CHECKS ====================

export type BedStatus = 'in' | 'absent' | 'excused';

export interface BedEntry {
  status: BedStatus;
  /** Excused: why (Sick bay, Exeat, School trip, …). */
  reason?: string | null;
  /** Absent: what was found when they were followed up. */
  followUp?: string | null;
  /** Absent: found afterwards (true) or still not found (false/undefined). */
  found?: boolean | null;
}

export interface BedCheck {
  id: string;
  hostelId: string;
  hostelName: string;
  /** ISO date-time the check started (random: whenever the checker starts it). */
  startedAt: string;
  finishedAt?: string | null;
  byUid: string;
  byName: string;
  byRole: string;
  status: 'open' | 'done';
  /** learnerId → entry, for every boarder of the hostel at the time. */
  entries: Record<string, BedEntry>;
  /** learnerId → name (so history reads well after learners leave). */
  names: Record<string, string>;
}

/** The starting list for a new check: every boarder unmarked, except those away (Excused). */
export function startEntries(boarderIds: string[], away: Map<string, BoardingLeave>): Record<string, BedEntry> {
  const out: Record<string, BedEntry> = {};
  for (const id of boarderIds) {
    const l = away.get(id);
    if (l) out[id] = { status: 'excused', reason: l.kind === 'exeat' ? 'Exeat' : 'Sick bay' };
  }
  return out;
}

export interface BedCheckCounts { total: number; inBed: number; absent: number; excused: number; unmarked: number; stillMissing: number }

export function countCheck(c: Pick<BedCheck, 'entries' | 'names'>, boarderIds?: string[]): BedCheckCounts {
  const ids = boarderIds ?? Object.keys(c.names);
  const n: BedCheckCounts = { total: ids.length, inBed: 0, absent: 0, excused: 0, unmarked: 0, stillMissing: 0 };
  for (const id of ids) {
    const e = c.entries[id];
    if (!e) n.unmarked++;
    else if (e.status === 'in') n.inBed++;
    else if (e.status === 'excused') n.excused++;
    else { n.absent++; if (!e.found) n.stillMissing++; }
  }
  return n;
}

/** Why a check can't be finished yet, or null. */
export function finishProblem(c: Pick<BedCheck, 'entries' | 'names'>): string | null {
  const n = countCheck(c);
  return n.unmarked ? `${n.unmarked} boarder${n.unmarked === 1 ? ' is' : 's are'} not marked yet.` : null;
}

export interface Absentee { learnerId: string; name: string; absent: number; checks: number }

/** Boarders absent in `min` or more of the last `last` finished checks of a hostel. */
export function repeatAbsentees(checks: BedCheck[], { last = 5, min = 2 } = {}): Absentee[] {
  const done = checks.filter(c => c.status === 'done').sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, last);
  const tally = new Map<string, Absentee>();
  for (const c of done) {
    for (const [id, name] of Object.entries(c.names)) {
      const t = tally.get(id) ?? { learnerId: id, name, absent: 0, checks: 0 };
      t.checks++;
      if (c.entries[id]?.status === 'absent') t.absent++;
      tally.set(id, t);
    }
  }
  return [...tally.values()].filter(t => t.absent >= min).sort((a, b) => b.absent - a.absent || a.name.localeCompare(b.name));
}

/** Boarders absent at a finished check and not found yet (the Boarding Master's alert). */
export function stillMissing(checks: BedCheck[]): Array<{ check: BedCheck; learnerId: string; name: string }> {
  const out: Array<{ check: BedCheck; learnerId: string; name: string }> = [];
  for (const c of checks) {
    if (c.status !== 'done') continue;
    for (const [id, e] of Object.entries(c.entries)) {
      if (e.status === 'absent' && !e.found) out.push({ check: c, learnerId: id, name: c.names[id] ?? id });
    }
  }
  return out.sort((a, b) => b.check.startedAt.localeCompare(a.check.startedAt));
}

// ==================== WELFARE NOTES ====================

export type WelfareCategory = 'health' | 'homesick' | 'bullying' | 'discipline' | 'property' | 'other' | 'referral';

export const WELFARE_LABEL: Record<WelfareCategory, string> = {
  health: 'Health',
  homesick: 'Homesick',
  bullying: 'Bullying',
  discipline: 'Discipline',
  property: 'Property lost / damaged',
  other: 'Other',
  referral: 'Referred to guidance',
};

export interface WelfareNote {
  id: string;
  learnerId: string;
  learnerName: string;
  hostelId: string;
  category: WelfareCategory;
  text: string;
  at: string;
  byUid: string;
  byName: string;
}

export function checkWelfareNote(input: { category?: string; text: string }): string[] {
  const p: string[] = [];
  if (!input.category || !(input.category in WELFARE_LABEL)) p.push('Choose what the note is about.');
  if (!input.text.trim()) p.push('Write the note.');
  else if (input.text.trim().length > 2000) p.push('Keep the note under 2,000 characters.');
  return p;
}

// ==================== GUARDIAN SMS ====================

export const SMS_MAX = 300;

/** A ready message the tutor can edit before sending. */
export function guardianTemplate(kind: 'unwell' | 'collect' | 'general', learnerName: string, schoolName = 'Kalabo Boarding Secondary School'): string {
  const first = learnerName.trim().split(/\s+/)[0] || learnerName;
  if (kind === 'unwell') return `${schoolName}: ${first} is unwell and is being cared for in the sick bay. We will keep you informed.`;
  if (kind === 'collect') return `${schoolName}: please collect ${first} from school. Contact the boarding office for details.`;
  return `${schoolName}: `;
}

// ==================== BED NUMBERS ====================

/** Bed numbers used twice in one hostel (learnerIds per duplicated number). */
export function duplicateBeds(rows: Array<{ id: string; bedNumber?: string | null }>): Map<string, string[]> {
  const by = new Map<string, string[]>();
  for (const r of rows) {
    const b = (r.bedNumber ?? '').trim().toUpperCase();
    if (!b) continue;
    by.set(b, [...(by.get(b) ?? []), r.id]);
  }
  return new Map([...by].filter(([, ids]) => ids.length > 1));
}

/** Sorts boarders in bed order (numbers numerically, then names), for walking the dorm. */
export function bedOrder<T extends { fullName: string; bedNumber?: string | null }>(rows: T[]): T[] {
  const key = (b?: string | null) => {
    const s = (b ?? '').trim();
    const m = /^(\D*)(\d+)(.*)$/.exec(s);
    return m ? [m[1].toUpperCase(), Number(m[2]), m[3]] as const : [s.toUpperCase(), Number.MAX_SAFE_INTEGER, ''] as const;
  };
  return [...rows].sort((a, b) => {
    if (!a.bedNumber && b.bedNumber) return 1;
    if (a.bedNumber && !b.bedNumber) return -1;
    const [pa, na, ra] = key(a.bedNumber);
    const [pb, nb, rb] = key(b.bedNumber);
    return pa.localeCompare(pb) || na - nb || ra.localeCompare(rb) || a.fullName.localeCompare(b.fullName);
  });
}
