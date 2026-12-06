// Demo mode — prepares the separate "demo" Firestore database.
//
// Called from Admin → Demo mode (client/pages/admin/DemoMode.tsx).
// Only an ADMIN OF THE REAL SCHOOL may call it (checked in the real database).
//
//   action 'prepare'  make sure the demo staff, the demo logins and the
//                     caller (as an admin) exist in the demo database.
//                     Nothing else is changed.
//   action 'reset'    delete EVERYTHING in the demo database, then 'prepare'.
//                     The browser then loads the demo school (classes,
//                     learners, results, SBA, attendance…) through the app's
//                     own services: client/services/demo/demoSeeder.ts.
//
// The real database is only READ (to check the caller). Demo logins exist in
// Firebase Authentication, but they have no record in the real database, so
// the real school's rules give them nothing.
//
// Staff, logins and the school's name are in staff.js (same folder).

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { DEMO_DATABASE_ID, DEMO_SCHOOL, DEMO_PASSWORD, DEMO_STAFF } = require('./staff');

const realDb = () => getFirestore();
const demoDb = () => getFirestore(admin.app(), DEMO_DATABASE_ID);

async function requireRealAdmin(request) {
  const uid = request.auth && request.auth.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in again.');
  const snap = await realDb().collection('users').doc(uid).get();
  const u = snap.exists ? snap.data() : null;
  if (!u || u.userType !== 'admin' || ['pending', 'rejected', 'inactive'].includes(u.status)) {
    throw new HttpsError('permission-denied', 'Only an administrator of the school can manage demo mode.');
  }
  return { uid, fullName: u.fullName || u.name || 'Administrator', email: u.email || (request.auth.token && request.auth.token.email) || '' };
}

/** Create (or reset the password of) a demo login. */
async function ensureLogin(person) {
  const auth = admin.auth();
  try {
    await auth.getUser(person.uid);
    await auth.updateUser(person.uid, { email: person.email, password: DEMO_PASSWORD, displayName: person.fullName, disabled: false });
  } catch (e) {
    if (e.code !== 'auth/user-not-found') throw e;
    try {
      await auth.createUser({ uid: person.uid, email: person.email, password: DEMO_PASSWORD, displayName: person.fullName });
    } catch (e2) {
      // The email is already used by another account: leave it, report it.
      if (e2.code === 'auth/email-already-exists') return false;
      throw e2;
    }
  }
  return true;
}

async function prepare(caller) {
  const db = demoDb();
  const now = FieldValue.serverTimestamp();
  const batch = db.batch();

  // The caller: an admin of the demo school too, so they stay signed in.
  batch.set(db.collection('users').doc(caller.uid), {
    fullName: caller.fullName,
    email: caller.email,
    userType: 'admin',
    status: 'active',
    isActive: true,
    emailVerified: true,
    schoolName: DEMO_SCHOOL.name,
    createdAt: now,
  }, { merge: true });

  const loginsMissing = [];
  for (const p of DEMO_STAFF) {
    if (p.login) {
      const ok = await ensureLogin(p);
      if (!ok) loginsMissing.push(p.email);
    }
    batch.set(db.collection('users').doc(p.uid), {
      fullName: p.fullName,
      email: p.email,
      userType: p.userType,
      status: 'active',
      isActive: true,
      profileComplete: true,
      emailVerified: true,
      gender: p.gender,
      phone: p.phone,
      subjects: p.subjects || [],
      departments: p.departments || [],
      department: (p.departments && p.departments[0]) || 'General',
      tsNumber: p.tsNumber || null,
      employeeNumber: p.employeeNumber || null,
      dateOfFirstAppointment: p.firstAppointment || null,
      schoolName: DEMO_SCHOOL.name,
      demo: true,
      createdAt: now,
    }, { merge: true });
  }

  // The assignment engine is on, as in a live school.
  batch.set(db.collection('system').doc('assignmentEngine'), {
    migratedAt: now,
    enforceAuthority: true,
  }, { merge: true });

  // What the browser shows on Admin → Demo mode.
  batch.set(db.collection('system').doc('demo'), {
    schoolName: DEMO_SCHOOL.name,
    preparedAt: now,
    preparedBy: caller.fullName,
  }, { merge: true });

  await batch.commit();
  return { loginsMissing };
}

/** Delete every collection of the demo database (never the real one). */
async function wipe() {
  const db = demoDb();
  if (db.databaseId !== DEMO_DATABASE_ID) {
    // Belt and braces: never wipe anything but the demo database.
    throw new HttpsError('internal', 'Refusing to clear a database that is not the demo database.');
  }
  const cols = await db.listCollections();
  for (const c of cols) await db.recursiveDelete(c);
  return cols.length;
}

exports.demoSetup = onCall({ timeoutSeconds: 540, memory: '512MiB' }, async request => {
  const caller = await requireRealAdmin(request);
  const action = (request.data && request.data.action) || 'prepare';
  if (!['prepare', 'reset'].includes(action)) {
    throw new HttpsError('invalid-argument', 'Unknown demo action.');
  }
  let cleared = 0;
  if (action === 'reset') cleared = await wipe();
  const { loginsMissing } = await prepare(caller);
  if (action === 'reset') {
    await demoDb().collection('system').doc('demo').set({ state: 'empty', seededAt: null, resetAt: FieldValue.serverTimestamp() }, { merge: true });
  }
  return {
    ok: true,
    action,
    cleared,
    school: DEMO_SCHOOL.name,
    staff: DEMO_STAFF.length,
    logins: DEMO_STAFF.filter(p => p.login).map(p => ({ email: p.email, role: p.loginRole })),
    loginsMissing,
  };
});

// For tests.
exports._internal = { requireRealAdmin, prepare, wipe };
