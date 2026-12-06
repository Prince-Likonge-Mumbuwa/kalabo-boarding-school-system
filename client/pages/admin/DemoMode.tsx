// @/pages/admin/DemoMode.tsx — Admin → Demo mode.
//
// Switch THIS browser to a fictional school (Sunrise Secondary School) to
// show the system to potential client schools, and back again.
//
//   Real school:  "Switch this browser to demo mode" → the Cloud Function
//                 demoSetup prepares the demo database (staff, logins, you as
//                 admin) → the page reloads on the demo school.
//   Demo school:  "Load demo data" fills it (classes, learners, marks, SBA,
//                 attendance…) with services/demo/demoSeeder.ts;
//                 "Reset demo data" empties it and loads it again (e.g. after
//                 a demo where you typed things in);
//                 "Exit demo mode" returns this browser to the real school.
//
// See DEMO_MODE.md.

import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { Loader2, MonitorPlay, LogOut, RefreshCw, Database, ShieldCheck, KeyRound, CheckCircle2 } from 'lucide-react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useAuth } from '@/hooks/useAuth';
import { db } from '@/lib/firebase';
import { DEMO_LOGINS, DEMO_MODE, DEMO_PASSWORD, DEMO_SCHOOL, enterDemoMode, exitDemoMode } from '@/lib/demoMode';
import { demoSetup } from '@/services/demo/demoApi';
import type { SeedProgress, SeedSummary } from '@/services/demo/demoSeeder';

type DemoStatus = { state?: string; summary?: SeedSummary; seededBy?: string } | null;

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
      <h2 className="text-base font-semibold text-gray-900 mb-3">{title}</h2>
      {children}
    </section>
  );
}

export default function DemoMode() {
  const { user } = useAuth();
  const actor = { uid: user?.uid || '', name: user?.fullName || user?.email || 'Administrator' };
  const [status, setStatus] = useState<DemoStatus>(null);
  const [busy, setBusy] = useState<'' | 'switch' | 'load' | 'reset'>('');
  const [progress, setProgress] = useState<SeedProgress | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const readStatus = async () => {
    if (!DEMO_MODE) return;
    try {
      const snap = await getDoc(doc(db, 'system', 'demo'));
      setStatus(snap.exists() ? (snap.data() as DemoStatus) : {});
    } catch {
      setStatus({});
    }
  };
  useEffect(() => { readStatus(); }, []);

  const switchToDemo = async () => {
    setError('');
    setBusy('switch');
    try {
      await demoSetup('prepare');
      enterDemoMode();
    } catch (e: any) {
      setError(e?.message || 'Could not prepare demo mode.');
      setBusy('');
    }
  };

  const load = async (reset: boolean) => {
    if (reset && !window.confirm('Delete everything in the DEMO school and load it again? The real school is not affected.')) return;
    setError('');
    setDone('');
    setBusy(reset ? 'reset' : 'load');
    try {
      if (reset) {
        setProgress({ step: 'Emptying the demo school', done: 0, total: 1 });
        await demoSetup('reset');
      }
      const { seedDemoSchool } = await import('@/services/demo/demoSeeder');
      const s = await seedDemoSchool(actor, setProgress);
      setDone(`Loaded: ${s.classes} classes, ${s.learners} learners, ${s.teachers} teachers, ${s.resultSheets} mark sheets, ${s.sbaSheets} SBA sheets, ${s.registers} registers.`);
      await readStatus();
    } catch (e: any) {
      setError(e?.message || 'Loading the demo data failed.');
    } finally {
      setBusy('');
      setProgress(null);
    }
  };

  const pct = progress ? Math.round((progress.done / Math.max(1, progress.total)) * 100) : 0;
  const ready = status?.state === 'ready';

  return (
    <DashboardLayout activeTab="demo-mode">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center gap-3">
          <MonitorPlay className="text-purple-600" size={26} />
          <div>
            <h1 className="text-xl font-bold text-gray-900">Demo mode</h1>
            <p className="text-sm text-gray-600">
              Show the system to other schools with a made-up school — {DEMO_SCHOOL.name} — instead of your real learners.
            </p>
          </div>
        </div>

        {!DEMO_MODE ? (
          <Card title="Switch this browser to demo mode">
            <ul className="text-sm text-gray-700 space-y-1.5 mb-4 list-disc pl-5">
              <li>Only <b>this browser</b> changes. Teachers at school keep working on the real data at the same time.</li>
              <li>The demo school is kept in a <b>separate database</b>. Nothing you do in the demo touches the real school.</li>
              <li>SMS are not sent and face recognition is off while in demo mode.</li>
              <li>A purple bar at the top shows you are in demo mode, with an <b>Exit demo</b> button.</li>
            </ul>
            <button
              onClick={switchToDemo}
              disabled={!!busy}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium disabled:opacity-50"
            >
              {busy === 'switch' ? <Loader2 className="animate-spin" size={16} /> : <MonitorPlay size={16} />}
              Switch this browser to demo mode
            </button>
          </Card>
        ) : (
          <>
            <Card title={ready ? 'The demo school is ready' : 'Load the demo school'}>
              {ready ? (
                <p className="text-sm text-gray-700 flex items-start gap-2 mb-4">
                  <CheckCircle2 size={18} className="text-green-600 shrink-0 mt-0.5" />
                  <span>
                    {status?.summary
                      ? `${status.summary.classes} classes, ${status.summary.learners} learners, ${status.summary.teachers} teachers, marks for this year's tests, SBA and three weeks of registers.`
                      : 'Demo data is loaded.'}{' '}
                    Open any page from the menu to show it.
                  </span>
                </p>
              ) : (
                <p className="text-sm text-gray-700 mb-4">
                  Fills {DEMO_SCHOOL.name} with 8 classes (Forms 1–3, Grade 12), about 240 learners, 21 teachers with
                  departments and HoDs, exam set-up and marks for this year's tests, SBA tasks, and daily registers for the
                  last three weeks. It takes a few minutes — keep this page open.
                </p>
              )}

              {progress && (
                <div className="mb-4">
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>{progress.step}…</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-purple-600 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {!ready && (
                  <button
                    onClick={() => load(false)}
                    disabled={!!busy}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium disabled:opacity-50"
                  >
                    {busy === 'load' ? <Loader2 className="animate-spin" size={16} /> : <Database size={16} />} Load demo data
                  </button>
                )}
                <button
                  onClick={() => load(true)}
                  disabled={!!busy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                >
                  {busy === 'reset' ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />} Reset demo data
                </button>
                <button
                  onClick={() => exitDemoMode()}
                  disabled={!!busy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                >
                  <LogOut size={16} /> Exit demo mode
                </button>
              </div>
              {!ready && (
                <p className="text-xs text-gray-500 mt-3">
                  If loading stopped half-way, use <b>Reset demo data</b>: it empties the demo school and loads it again.
                </p>
              )}
            </Card>

            <Card title="Demo logins (to show what teachers see)">
              <p className="text-sm text-gray-600 mb-3">
                Sign out, then sign in with one of these <b>in this browser</b> (demo mode on). They do not open the real school.
              </p>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <tbody>
                    {DEMO_LOGINS.map(l => (
                      <tr key={l.email} className="border-t border-gray-100">
                        <td className="py-2 pr-3 text-gray-700">{l.role}</td>
                        <td className="py-2 font-mono text-gray-900">{l.email}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-sm text-gray-700 mt-3 flex items-center gap-2">
                <KeyRound size={15} className="text-gray-500" /> Password for all: <span className="font-mono">{DEMO_PASSWORD}</span>
              </p>
            </Card>
          </>
        )}

        <p className="text-xs text-gray-500 flex items-start gap-2">
          <ShieldCheck size={14} className="shrink-0 mt-0.5" />
          The real school's data is never shown or changed in demo mode. Typing <span className="font-mono">?demo=off</span> at
          the end of any address also leaves demo mode.
        </p>

        {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
        {done && <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">{done}</p>}
      </div>
    </DashboardLayout>
  );
}
