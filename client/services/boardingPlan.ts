// @/services/boardingPlan.ts — boarding rules: hostels, beds, who boards.
//
// Every learner is a BOARDER or a DAY SCHOLAR (learners/{id}.boarding =
// 'boarder' | 'day'; missing = not set yet, e.g. learners enrolled before
// this feature). A boarder has a hostel (hostelId, hostelName).
//
// Hostels are created by the admin (hostels/{id}): name, boys or girls,
// number of beds, optional hostel tutor. Beds used are COUNTED from the
// active learners in the hostel, never stored, so they can't drift: a
// learner who leaves, graduates or whose admission is cancelled frees the
// bed at once.
//
// At admission (services/admissionsService.ts) a boarder is placed in the
// hostel of their sex with the most free beds. The officer can pick another
// hostel; a full hostel can't take more.
//
// No Firebase here, so it can be tested on its own (boardingPlan.spec.ts).
// Firestore reads and writes: services/hostelService.ts.

export type Boarding = 'boarder' | 'day';
export type HostelGender = 'male' | 'female';

export interface Hostel {
  id: string;
  name: string;
  /** Who the hostel is for: 'male' = boys, 'female' = girls. */
  gender: HostelGender;
  beds: number;
  tutorTeacherId?: string | null;
  tutorName?: string | null;
  isActive: boolean;
}

/** The learner fields boarding needs. */
export interface BoardingLearner {
  id: string;
  fullName: string;
  gender?: string | null;
  studentId?: string | null;
  classId?: string | null;
  className?: string | null;
  classType?: string | null;
  classLevel?: number | null;
  status?: string | null;
  boarding?: Boarding | null;
  hostelId?: string | null;
}

export interface HostelUse {
  used: number;
  free: number;
  /** Boarders whose sex doesn't match the hostel (shown as a warning). */
  mismatched: number;
}

export const GENDER_LABEL: Record<HostelGender, string> = { male: 'Boys', female: 'Girls' };

/** Learners who count: active ones (old records have no status). */
export const isActiveLearner = (l: { status?: string | null }) => !l.status || l.status === 'active';

/** Beds used and free in each hostel, counted from active boarders. */
export function hostelOccupancy(hostels: Hostel[], learners: BoardingLearner[]): Map<string, HostelUse> {
  const out = new Map<string, HostelUse>();
  for (const h of hostels) out.set(h.id, { used: 0, free: h.beds, mismatched: 0 });
  for (const l of learners) {
    if (!isActiveLearner(l) || l.boarding !== 'boarder' || !l.hostelId) continue;
    const h = hostels.find(x => x.id === l.hostelId);
    const u = out.get(l.hostelId);
    if (!h || !u) continue;
    u.used++;
    if (l.gender && l.gender !== h.gender) u.mismatched++;
  }
  for (const h of hostels) {
    const u = out.get(h.id)!;
    u.free = Math.max(0, h.beds - u.used);
  }
  return out;
}

/** Hostels a learner of this sex can be placed in now (active, right sex, a free bed), most free beds first. */
export function hostelsWithRoom(hostels: Hostel[], use: Map<string, HostelUse>, gender: string | null | undefined): Hostel[] {
  return hostels
    .filter(h => h.isActive && (!gender || h.gender === gender) && (use.get(h.id)?.free ?? 0) > 0)
    .sort((a, b) => (use.get(b.id)!.free - use.get(a.id)!.free) || a.name.localeCompare(b.name));
}

/** The automatic choice: the hostel of the learner's sex with the most free beds. */
export function chooseHostel(
  hostels: Hostel[],
  use: Map<string, HostelUse>,
  gender: string | null | undefined,
): { hostel: Hostel; reason: string } | null {
  const best = hostelsWithRoom(hostels, use, gender)[0];
  if (!best) return null;
  const free = use.get(best.id)!.free;
  return { hostel: best, reason: `${best.name} has the most free beds (${free} of ${best.beds}).` };
}

/** Why a learner can't go into this hostel now, or null when they can. */
export function hostelProblem(
  hostel: Hostel | undefined,
  use: Map<string, HostelUse>,
  learner: { gender?: string | null; hostelId?: string | null },
): string | null {
  if (!hostel) return 'Choose a hostel.';
  if (!hostel.isActive) return `${hostel.name} is closed.`;
  if (learner.gender && learner.gender !== hostel.gender) return `${hostel.name} is for ${GENDER_LABEL[hostel.gender].toLowerCase()}.`;
  const already = learner.hostelId === hostel.id;
  if (!already && (use.get(hostel.id)?.free ?? 0) <= 0) return `${hostel.name} is full (${hostel.beds} beds).`;
  return null;
}

/** Checks a hostel before saving. `used` = boarders in it now (a hostel can't have fewer beds than boarders). */
export function checkHostel(
  input: { name: string; gender?: string; beds: number },
  others: Hostel[],
  used = 0,
): string[] {
  const problems: string[] = [];
  const name = input.name.trim();
  if (!name) problems.push('Give the hostel a name.');
  else if (others.some(h => h.name.trim().toLowerCase() === name.toLowerCase())) problems.push(`There is already a hostel called ${name}.`);
  if (input.gender !== 'male' && input.gender !== 'female') problems.push('Choose boys or girls.');
  if (!Number.isInteger(input.beds) || input.beds < 1) problems.push('Beds must be a whole number, at least 1.');
  else if (input.beds > 2000) problems.push('That is a lot of beds. Check the number.');
  else if (input.beds < used) problems.push(`${used} boarders are in this hostel already, so it needs at least ${used} beds.`);
  return problems;
}

export interface BoardingRow {
  label: string;
  boarders: number;
  day: number;
  notSet: number;
  total: number;
}

export interface BoardingSummary extends BoardingRow {
  boys: number;
  girls: number;
  /** Boarders with no hostel (should not happen; shown so it gets fixed). */
  noHostel: number;
  byLevel: BoardingRow[];
}

const levelLabel = (type?: string | null, level?: number | null) =>
  level == null ? 'No class' : `${type === 'grade' ? 'Grade' : 'Form'} ${level}`;

/** Boarders, day scholars and not set, overall and per form/grade (active learners only). */
export function boardingSummary(learners: BoardingLearner[]): BoardingSummary {
  const total: BoardingSummary = { label: 'All', boarders: 0, day: 0, notSet: 0, total: 0, boys: 0, girls: 0, noHostel: 0, byLevel: [] };
  const rows = new Map<string, BoardingRow & { sort: string }>();
  for (const l of learners) {
    if (!isActiveLearner(l)) continue;
    const label = levelLabel(l.classType, l.classLevel);
    const sort = `${l.classType === 'grade' ? 'b' : 'a'}${String(l.classLevel ?? 99).padStart(2, '0')}`;
    const row = rows.get(label) ?? { label, boarders: 0, day: 0, notSet: 0, total: 0, sort };
    const k = l.boarding === 'boarder' ? 'boarders' : l.boarding === 'day' ? 'day' : 'notSet';
    row[k]++; row.total++;
    total[k]++; total.total++;
    if (l.boarding === 'boarder') {
      if (l.gender === 'male') total.boys++;
      else if (l.gender === 'female') total.girls++;
      if (!l.hostelId) total.noHostel++;
    }
    rows.set(label, row);
  }
  total.byLevel = [...rows.values()].sort((a, b) => a.sort.localeCompare(b.sort)).map(({ sort: _s, ...r }) => r);
  return total;
}
