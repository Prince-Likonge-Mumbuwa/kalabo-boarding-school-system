// node --test src/lib/requireSmsSender.selftest.js
const test = require('node:test');
const assert = require('node:assert');
const { requireSmsSender } = require('./requireSmsSender');

function fakeRes() {
  const r = { statusCode: 200, body: null };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  return r;
}
const req = (token) => ({ headers: token ? { authorization: `Bearer ${token}` } : {}, get(h) { return this.headers[h.toLowerCase()]; } });
const auth = { verifyIdToken: async (t) => { if (['admin', 'tutor', 'master', 'other', 'pending'].includes(t)) return { uid: t }; throw new Error('bad'); } };

const data = {
  users: { admin: { userType: 'admin', status: 'active', fullName: 'Head' }, tutor: { userType: 'teacher', status: 'active', fullName: 'Mr Tutor' }, master: { userType: 'teacher', status: 'active' }, other: { userType: 'teacher', status: 'active' }, pending: { userType: 'teacher', status: 'pending' } },
  staff_roles: { 'master__boarding-master': { status: 'active' } },
  hostels: { K: { tutorTeacherId: 'tutor' }, Z: { tutorTeacherId: 'someoneElse' } },
  learners: { L1: { studentId: 'F1A_001', boarding: 'boarder', hostelId: 'K', status: 'active' }, L2: { studentId: 'F1A_002', boarding: 'boarder', hostelId: 'Z' }, L3: { studentId: 'F1A_003', boarding: 'day' } },
};
const db = {
  collection: (name) => ({
    doc: (id) => ({ get: async () => ({ exists: !!data[name]?.[id], id, data: () => data[name][id] }) }),
    where: (field, _op, value) => ({ limit: () => ({ get: async () => {
      const docs = Object.entries(data[name] || {}).filter(([, v]) => v[field] === value).map(([id, v]) => ({ id, data: () => v }));
      return { empty: docs.length === 0, docs };
    } }) }),
  }),
};
const one = (studentId) => ({ target: { type: 'student', studentId }, category: 'general' });

test('an admin may send anything', async () => {
  const u = await requireSmsSender(req('admin'), fakeRes(), { target: { type: 'all' } }, { auth, db });
  assert.deepStrictEqual(u, { uid: 'admin', name: 'Head', role: 'admin' });
});

test('a hostel tutor may message a guardian of a boarder in their hostel only', async () => {
  assert.strictEqual((await requireSmsSender(req('tutor'), fakeRes(), one('L1'), { auth, db })).role, 'hostel-tutor');
  assert.strictEqual((await requireSmsSender(req('tutor'), fakeRes(), one('F1A_001'), { auth, db })).role, 'hostel-tutor'); // custom id
  const res = fakeRes();
  assert.strictEqual(await requireSmsSender(req('tutor'), res, one('L2'), { auth, db }), null);
  assert.strictEqual(res.statusCode, 403);
});

test('the Boarding Master may message any boarder\'s guardian, but not day scholars or everyone', async () => {
  assert.strictEqual((await requireSmsSender(req('master'), fakeRes(), one('L2'), { auth, db })).role, 'boarding-master');
  for (const ctx of [one('L3'), { target: { type: 'all' } }, { ...one('L1'), category: 'summons' }]) {
    const res = fakeRes();
    assert.strictEqual(await requireSmsSender(req('master'), res, ctx, { auth, db }), null);
    assert.strictEqual(res.statusCode, 403);
  }
});

test('other teachers, pending accounts and bad tokens are refused', async () => {
  for (const [t, code] of [['other', 403], ['pending', 403], ['nope', 401], ['', 401]]) {
    const res = fakeRes();
    assert.strictEqual(await requireSmsSender(req(t), res, one('L1'), { auth, db }), null);
    assert.strictEqual(res.statusCode, code);
  }
  const res = fakeRes();
  assert.strictEqual(await requireSmsSender(req('tutor'), res, one('missing'), { auth, db }), null);
  assert.strictEqual(res.statusCode, 404);
});
