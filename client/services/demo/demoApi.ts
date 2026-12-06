// @/services/demo/demoApi.ts — calls the Cloud Function `demoSetup`
// (sms-functions/functions/src/demo/demoSetup.js).
//   prepare: demo staff, demo logins and you (as admin) in the demo database
//   reset:   empty the demo database first, then prepare
// Firebase Functions is loaded only when this is used.

export interface DemoSetupResult {
  ok: boolean;
  action: 'prepare' | 'reset';
  cleared: number;
  school: string;
  staff: number;
  logins: Array<{ email: string; role: string }>;
  loginsMissing: string[];
}

export async function demoSetup(action: 'prepare' | 'reset'): Promise<DemoSetupResult> {
  const [m, fb] = await Promise.all([import('firebase/functions'), import('@/lib/firebase')]);
  const fns = m.getFunctions(fb.app, 'us-central1');
  try {
    const res = await m.httpsCallable<{ action: string }, DemoSetupResult>(fns, 'demoSetup', { timeout: 540_000 })({ action });
    return res.data;
  } catch (e) {
    const err = e as { code?: string; message?: string };
    const code = (err.code || '').replace(/^functions\//, '');
    if (code === 'not-found' || code === 'internal' && (!err.message || err.message === 'internal')) {
      throw new Error('The demo set-up function is not deployed yet. Run deploy-demo-mode.bat on the school computer (see DEMO_MODE.md).');
    }
    throw new Error(err.message || 'Demo set-up failed.');
  }
}
