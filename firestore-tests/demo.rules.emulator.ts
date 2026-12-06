// Demo mode: the whole demo school is loaded by an ADMIN through the app's own
// services, against the real Firestore rules (emulator). Run with
// `pnpm test:rules`. If a rule refuses any step, this test fails.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';

const h = vi.hoisted(() => ({ db: null as any, auth: { currentUser: null as any } }));
vi.mock('@/lib/firebase', () => ({ get db() { return h.db; }, get auth() { return h.auth; }, app: {} }));
vi.mock('@/lib/demoMode', async orig => ({ ...(await orig<typeof import('@/lib/demoMode')>()), DEMO_MODE: true }));

import { seedDemoSchool } from '@/services/demo/demoSeeder';
import { DEMO_CLASSES } from '@/services/demo/demoPlan';

const require_ = createRequire(import.meta.url);
const { DEMO_STAFF } = require_('../sms-functions/functions/src/demo/staff.js');

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-kalabo-demomode',
    firestore: { rules: readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8085 },
  });
  await env.clearFirestore();
  // What the Cloud Function demoSetup writes ('prepare').
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/ADMIN'), { userType: 'admin', fullName: 'Grace Mubiana', status: 'active' });
    for (const p of DEMO_STAFF) {
      await setDoc(doc(db, `users/${p.uid}`), {
        fullName: p.fullName, email: p.email, userType: p.userType, status: 'active', isActive: true,
        subjects: p.subjects, departments: p.departments, department: p.departments[0] || 'General',
      });
    }
    await setDoc(doc(db, 'system/assignmentEngine'), { migratedAt: 'x', enforceAuthority: true });
    await setDoc(doc(db, 'system/demo'), { schoolName: 'Sunrise Secondary School' });
  });
  h.db = env.authenticatedContext('ADMIN').firestore();
  h.auth.currentUser = { uid: 'ADMIN', displayName: 'Grace Mubiana' };
}, 60_000);
afterAll(async () => { await env?.cleanup(); });

describe('Load demo data (admin, real rules)', () => {
  it('fills the demo school through the app services', async () => {
    const steps = new Set<string>();
    const summary = await seedDemoSchool(
      { uid: 'ADMIN', name: 'Grace Mubiana' },
      p => steps.add(p.step),
      new Date(2026, 11, 5, 10, 0, 0)
    );
    console.log('summary', JSON.stringify(summary), [...steps].join(' > '));

    expect(summary.classes).toBe(DEMO_CLASSES.length);
    expect(summary.learners).toBe(DEMO_CLASSES.reduce((n, c) => n + c.size, 0));
    expect(summary.resultSheets).toBeGreaterThan(400);
    expect(summary.sbaSheets).toBeGreaterThan(30);

    await env.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();
      const count = async (c: string, ...w: [string, any][]) =>
        (await getDocs(w.length ? query(collection(db, c), ...w.map(([f, v]) => where(f, '==', v))) : collection(db, c))).size;
      const learners = await count('learners');
      const results = await count('results');
      const sba = await count('sba_results');
      const att = await count('attendance_sessions');
      const slots = await count('class_slots');
      console.log({ learners, results, sba, att, slots });
      expect(learners).toBe(summary.learners);
      expect(results).toBeGreaterThan(10_000);
      expect(sba).toBeGreaterThan(1000);
      expect(att).toBe(DEMO_CLASSES.length * 15);
      // The demo form teacher has Form 2A and Mathematics there.
      const f2a = (await getDocs(query(collection(db, 'classes'), where('name', '==', 'Form 2A')))).docs[0];
      const ft = await getDocs(query(collection(db, 'class_slots'), where('classId', '==', f2a.id), where('ownerTeacherId', '==', 'demo-formteacher')));
      expect(ft.size).toBe(2);
      expect((await getDoc(doc(db, 'system/demo'))).data()?.state).toBe('ready');
    });
  }, 600_000);

  it('refuses to load twice', async () => {
    await expect(seedDemoSchool({ uid: 'ADMIN', name: 'x' })).rejects.toThrow(/already has data/);
  });
});
