// @/lib/school.ts — the school's name, in one place.
//
// Every page, PDF and SMS takes the school name from here, so demo mode can
// show the fictional demo school instead (see lib/demoMode.ts).
// To rename the real school, change REAL_SCHOOL below.

import { DEMO_MODE, DEMO_SCHOOL } from './demoMode';

const REAL_SCHOOL = {
  name: 'Kalabo Boarding Secondary School',
  smsName: 'Kalabo Boarding Sec',
  shortName: 'Kalabo Boarding',
};

/** "Kalabo Boarding Secondary School" (or the demo school). */
export const SCHOOL_NAME: string = DEMO_MODE ? DEMO_SCHOOL.name : REAL_SCHOOL.name;

/** "KALABO BOARDING SECONDARY SCHOOL", for PDF headings. */
export const SCHOOL_NAME_CAPS: string = SCHOOL_NAME.toUpperCase();

/** Short name for SMS (keeps messages to one segment). */
export const SCHOOL_SMS_NAME: string = DEMO_MODE ? DEMO_SCHOOL.smsName : REAL_SCHOOL.smsName;

/** "Kalabo Boarding" — in sentences. */
export const SCHOOL_SHORT_NAME: string = DEMO_MODE ? 'Sunrise Secondary' : REAL_SCHOOL.shortName;

/** The app's short brand ("KalaboBoarding" — in the header and sign-in page). */
export const APP_BRAND: string = DEMO_MODE ? 'SunriseSecondary' : 'KalaboBoarding';

/** Place line on certificates. */
export const SCHOOL_LOCATION: string = DEMO_MODE ? 'Sunrise District, Zambia' : 'Kalabo, Western Province, Zambia';

/** Short name at the foot of results SMS ("Kalabo Sec School"). */
export const SCHOOL_SMS_FOOTER: string = DEMO_MODE ? 'Sunrise Sec School' : 'Kalabo Sec School';
