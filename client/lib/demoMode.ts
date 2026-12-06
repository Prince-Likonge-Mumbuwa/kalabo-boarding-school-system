// @/lib/demoMode.ts — the "demo mode" switch (one browser at a time).
//
// Demo mode is for showing the system to potential client schools.
// When it is ON in a browser:
//   • the whole app reads and writes the SEPARATE Firestore database "demo"
//     (lib/firebase.ts picks it), which holds a fictional school,
//     Sunrise Secondary School. The real school's database is never touched.
//   • the school name and crest are the demo school's (lib/school.ts).
//   • SMS are not sent and face recognition is off (no cost, no real phones).
//   • a purple bar at the top says "Demo mode" with an Exit button.
// Other browsers (teachers at school) keep working on the real data.
//
// The switch is kept in this browser's localStorage. Turn it on from
// Admin → Demo mode; turn it off with "Exit demo" in the bar, or by opening
// any page with ?demo=off in the address.
//
// This file must not import Firebase: lib/firebase.ts reads it first.

const KEY = 'kalabo.demoMode';

/** Name of the Firestore database that holds the demo school. */
export const DEMO_DATABASE_ID = 'demo';

/** The fictional school shown in demo mode. */
export const DEMO_SCHOOL = {
  name: 'Sunrise Secondary School',
  smsName: 'Sunrise Sec',
  district: 'Sunrise District',
  province: 'Demo Province',
} as const;

/** Password of the demo logins (they only work in demo mode). */
export const DEMO_PASSWORD = 'SunriseDemo#2026';

/** Demo logins created by "Load demo data" (Admin → Demo mode). */
export const DEMO_LOGINS = [
  { role: 'Admin', email: 'demo.admin@sunrise-demo.school' },
  { role: 'Form teacher (Form 2A), Mathematics', email: 'demo.formteacher@sunrise-demo.school' },
  { role: 'Head of Department, Natural Sciences', email: 'demo.hod@sunrise-demo.school' },
  { role: 'Subject teacher, English', email: 'demo.teacher@sunrise-demo.school' },
] as const;

function readFlag(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const q = new URLSearchParams(window.location.search).get('demo');
    if (q === 'off') {
      window.localStorage.removeItem(KEY);
      return false;
    }
    return window.localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

/** True when this browser is in demo mode (fixed for the life of the page). */
export const DEMO_MODE: boolean = readFlag();

/** Page that manages demo mode. */
export const DEMO_PAGE = '/dashboard/admin/demo-mode';

/** Switch this browser to demo mode. The page reloads on the demo school. */
export function enterDemoMode(goTo: string = DEMO_PAGE): void {
  try {
    window.localStorage.setItem(KEY, 'on');
  } catch {
    /* private browsing: nothing to do */
  }
  window.location.assign(goTo);
}

/** Back to the real school. The page reloads. */
export function exitDemoMode(goTo: string = '/'): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  window.location.assign(goTo);
}

/** Message for features that are switched off in demo mode. */
export const demoOff = (what: string) =>
  `${what} is switched off in demo mode (nothing is sent to real people). In a live school this works normally.`;
