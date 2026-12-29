// superadmin/theme.tsx: everything that makes the console look like THIS app.
//
// The other files in this folder are the same in Kalabo Boarding and in
// Catalyst AI (copy a fix from one to the other). Only this file differs: the
// colours, the logo, the names, and which sections exist.
import type { FinanceView } from '@/types/ai';
import { SCHOOL_LOGO_URL } from '@/lib/schoolLogo';
export { RingStat } from '@/components/home/RingStat';

export const T = {
  /** Headings and strong text. */
  ink: 'text-gray-900',
  /** The main button. */
  primary: 'bg-blue-600 text-white hover:bg-blue-700',
  /** Quiet tinted squares behind icons. */
  soft: 'bg-blue-50 text-blue-700',
  /** Text links. */
  link: 'text-blue-700 hover:text-blue-900',
  /** Small label above a page title. */
  eyebrow: 'text-blue-600',
  /** The icon of the open section, and small marks. */
  accent: 'text-blue-500',
  /** Counts that ask for attention. */
  badge: 'bg-blue-600 text-white',
  /** Progress bars. */
  bar: 'bg-gradient-to-r from-blue-600 to-sky-400',
  /** The gradient word in the banner. */
  headline: 'bg-gradient-to-r from-blue-400 via-sky-300 to-blue-200 bg-clip-text text-transparent',
  /** A chosen card or tab. */
  chosen: 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600',
  hoverText: 'hover:text-blue-700',
} as const;

/** The colours of the three rings on the overview (RingStat's own names). */
export const RING_TONES = ['blue', 'ink', 'sky'] as const;

export const APP_NAME: string = 'Kalabo Boarding';
/** This app's calendar is under Admin → Settings, not here. */
export const HAS_CALENDAR = false;

export const AppMark = ({ size = 28 }: { size?: number }) => <img src={SCHOOL_LOGO_URL} alt="" width={size} height={size} className="shrink-0 object-contain" />;

/** Which app a teacher signs in to: the school app's Firebase project, or Catalyst AI's. */
export const appOf = (project?: string): 'Catalyst AI' | 'Kalabo Boarding' =>
  !project || project === (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined) ? 'Kalabo Boarding' : 'Catalyst AI';

/** This app's own fees (the AI server keeps the two apps' fees apart). */
export const ownFees = (f: FinanceView) => ({ termFee: f.termFee, monthFee: f.monthFee ?? 100 });
