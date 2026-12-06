// The whole demo school, loaded through the app services into the in-memory
// Firestore (test/fakeFirestore.ts). The real rules are checked separately in
// firestore-tests/demo.rules.emulator.ts (needs the Firestore emulator).
import { describe, expect, it, vi, beforeAll } from 'vitest';
import { createRequire } from 'node:module';

vi.mock('firebase/firestore', async () => await import('../../test/fakeFirestore'));
vi.mock('@/lib/auditedFirestore', async () => await import('../../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: { currentUser: { uid: 'ADMIN' } }, app: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({}), onAuthStateChanged: () => () => {} }));
vi.mock('@/lib/demoMode', async orig => ({ ...(await orig<typeof import('@/lib/demoMode')>()), DEMO_MODE: true }));

import { resetStore, store } from '../../test/fakeFirestore';
import { seedDemoSchool } from './demoSeeder';
import { DEMO_CLASSES, allocateTeachers, demoTerms, makeLearners } from './demoPlan';

const require_ = createRequire(import.meta.url);
const { DEMO_STAFF } = require_('../../../sms-functions/functions/src/demo/staff.js');

const users = () => {
  const u: Record<string, any> = { ADMIN: { userType: 'admin', fullName: 'Grace Mubiana', status: 'active' } };
  for (const p of DEMO_STAFF) u[p.uid] = { fullName: p.fullName, email: p.email, userType: p.userType, status: 'active', subjects: p.subjects, departments: p.departments };
  return u;
};

describe('demo plan', () => {
  it('every class subject has a teacher, and the demo logins have classes', () => {
    const staff = DEMO_STAFF.filter((p: any) => p.userType === 'teacher').map((p: any) => ({ id: p.uid, name: p.fullName, subjects: p.subjects }));
    const a = allocateTeachers(staff);
    expect(a.length).toBe(DEMO_CLASSES.reduce((n, c) => n + c.subjects.length, 0));
    for (const uid of ['demo-formteacher', 'demo-hod', 'demo-teacher']) expect(a.some(x => x.teacherId === uid)).toBe(true);
  });
  it('the same school every time', () => {
    expect(makeLearners(DEMO_CLASSES[0], 2026)).toEqual(makeLearners(DEMO_CLASSES[0], 2026));
  });
  it('Term 3 on 5 December: two tests written, the exam still to come', () => {
    const t = demoTerms(new Date(2026, 11, 5));
    expect(t.map(x => `${x.term} ${x.year}`)).toEqual(['Term 1 2026', 'Term 2 2026', 'Term 3 2026']);
    expect(t[2].done).toEqual(['week4', 'week8']);
    expect(t[0].done.length).toBe(3);
  });
});

describe('Load demo data', () => {
  beforeAll(() => resetStore({ users: users(), system: { assignmentEngine: { migratedAt: 'x', enforceAuthority: true } } }));

  it('fills the school', async () => {
    const steps: string[] = [];
    const s = await seedDemoSchool({ uid: 'ADMIN', name: 'Grace Mubiana' }, p => { if (steps[steps.length - 1] !== p.step) steps.push(p.step); }, new Date(2026, 11, 5, 10));
    const n = (c: string) => store.get(c)?.size ?? 0;
    console.log(JSON.stringify(s), steps.join(' > '));
    console.log({ classes: n('classes'), learners: n('learners'), results: n('results'), sba: n('sba_results'), att: n('attendance_sessions'), slots: n('class_slots'), assignments: n('teacher_assignments'), examConfigs: n('examConfigs'), staff_roles: n('staff_roles') });
    expect(n('classes')).toBe(8);
    expect(n('learners')).toBe(DEMO_CLASSES.reduce((x, c) => x + c.size, 0));
    expect(n('results')).toBeGreaterThan(10_000);
    expect(n('sba_results')).toBeGreaterThan(1000);
    expect(n('attendance_sessions')).toBe(8 * 15);
    expect(n('examConfigs')).toBe(3);
    expect(store.get('system')?.get('demo')?.state).toBe('ready');
  }, 300_000);

  it('refuses to load twice', async () => {
    await expect(seedDemoSchool({ uid: 'ADMIN', name: 'x' })).rejects.toThrow(/already has data/);
  });
});
