// requireSmsSender(req, res, { target, category }) — who may send an announcement SMS.
//
//   * An approved ADMINISTRATOR may send anything (as before, see requireAdmin.js).
//   * BOARDING STAFF may send ONE ordinary message to ONE boarder's guardian
//     (target.type 'student', category 'general'), when the learner is an
//     active boarder and the sender is:
//       - the Boarding Master or Assistant Boarding Master
//         (staff_roles/{uid}__boarding-master / __boarding-assistant, active), or
//       - the tutor of the learner's hostel (hostels/{hostelId}.tutorTeacherId).
//     Used by My Hostel (client/services/boardingCareService.ts sendGuardianSms).
//
// Returns { uid, name, role } when allowed. Otherwise it has already answered
// (401 / 403 / 404) and returns null:   if (!(await requireSmsSender(req, res, {...}))) return;

const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const { bearer } = require('./requireAdmin');

async function findLearner(db, studentId) {
  const byCustom = await db.collection('learners').where('studentId', '==', studentId).limit(1).get();
  if (!byCustom.empty) return byCustom.docs[0];
  const byId = await db.collection('learners').doc(studentId).get();
  return byId.exists ? byId : null;
}

async function activeRole(db, uid, role) {
  const snap = await db.collection('staff_roles').doc(`${uid}__${role}`).get();
  return snap.exists && snap.data().status === 'active';
}

async function requireSmsSender(req, res, { target, category } = {}, { auth = getAuth(), db = getFirestore() } = {}) {
  const token = bearer(req);
  if (!token) {
    res.status(401).json({ success: false, error: 'Please sign in again to send SMS.' });
    return null;
  }
  let decoded;
  try {
    decoded = await auth.verifyIdToken(token);
  } catch (e) {
    res.status(401).json({ success: false, error: 'Your sign-in has expired. Please refresh the page and sign in again.' });
    return null;
  }

  const snap = await db.collection('users').doc(decoded.uid).get();
  const user = snap.exists ? snap.data() : null;
  const approved = user && !['pending', 'rejected'].includes(user.status);
  const name = (user && (user.fullName || user.name || user.email)) || 'Staff';
  if (user && approved && user.userType === 'admin') return { uid: decoded.uid, name, role: 'admin' };

  const deny = (msg) => { res.status(403).json({ success: false, error: msg }); return null; };
  if (!user || !approved || user.userType !== 'teacher') return deny('Only an administrator can send SMS.');
  if (!target || target.type !== 'student' || !target.studentId || category === 'summons') {
    return deny('Only an administrator can send SMS to more than one guardian.');
  }

  const learner = await findLearner(db, String(target.studentId));
  if (!learner) {
    res.status(404).json({ success: false, error: 'Learner not found.' });
    return null;
  }
  const l = learner.data();
  const active = !l.status || l.status === 'active';
  if (!active || l.boarding !== 'boarder' || !l.hostelId) return deny('You can only send SMS to guardians of boarders in your hostel.');

  if (await activeRole(db, decoded.uid, 'boarding-master')) return { uid: decoded.uid, name, role: 'boarding-master' };
  if (await activeRole(db, decoded.uid, 'boarding-assistant')) return { uid: decoded.uid, name, role: 'boarding-assistant' };
  const hostel = await db.collection('hostels').doc(String(l.hostelId)).get();
  if (hostel.exists && hostel.data().tutorTeacherId === decoded.uid) return { uid: decoded.uid, name, role: 'hostel-tutor' };
  return deny('You can only send SMS to guardians of boarders in your hostel.');
}

module.exports = { requireSmsSender };
