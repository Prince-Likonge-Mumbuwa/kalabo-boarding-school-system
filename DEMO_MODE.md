# Demo mode — show the system to other schools

Demo mode lets an admin switch **one browser** (e.g. your laptop at a meeting)
to a made-up school, **Sunrise Secondary School**, full of sample data:
classes, learners, teachers, departments, marks, SBA and attendance. The real
Kalabo Boarding data is never shown or changed.

## How it works

| | Real school | Demo school |
|---|---|---|
| Database | Firestore `(default)` | separate Firestore database **`demo`** (same Firebase project) |
| Who sees it | everyone | only a browser switched to demo mode |
| School name / crest | Kalabo Boarding | Sunrise Secondary School, sunrise crest |
| SMS | sent | **not sent** (message: switched off in demo mode) |
| Face recognition | on | **off** |
| Parent / sponsor portal | Cloud Function | reads the demo database directly |

The switch is stored in the browser (`localStorage` key `kalabo.demoMode`).
`client/lib/firebase.ts` opens the `demo` database when it is on, so **every
page** works on the demo school with no other change. A purple bar on every
page says *Demo mode* and has **Exit demo**. Adding `?demo=off` to any
address also leaves demo mode.

## Using it

1. Sign in as an admin → menu **Demo mode** → **Switch this browser to demo mode**.
   (The Cloud Function `demoSetup` makes sure the demo staff exist and makes
   you an admin of the demo school, so you stay signed in.)
2. The page reloads on the demo school → **Load demo data** (a few minutes,
   with a progress bar). Done once; it stays until you reset it.
3. Demonstrate. To show a teacher's view, sign out and sign in (still in this
   browser) with a demo login:

   | Role | Email |
   |---|---|
   | Admin | demo.admin@sunrise-demo.school |
   | Form teacher (Form 2A), Mathematics | demo.formteacher@sunrise-demo.school |
   | Head of Department, Natural Sciences | demo.hod@sunrise-demo.school |
   | Subject teacher, English | demo.teacher@sunrise-demo.school |

   Password for all: `SunriseDemo#2026`. They do nothing on the real school.
4. After a demo where you typed things in: **Reset demo data** empties the
   demo school and loads it fresh.
5. **Exit demo** (purple bar) → back to Kalabo Boarding.

## What the demo school contains

- 8 classes for the current year: Form 1A/1B, 2A/2B, 3A/3B, Grade 12A/12B,
  about 240 learners (Zambian names, guardians, sponsors such as KGS, CAMFED,
  CDF, WISE; phone numbers `+26097000xxxx`, all made up).
- 21 teachers in 7 departments, 4 HoDs, form teachers, every class subject
  allocated (class slots, as the assignment engine does it).
- Exam set-up for the current term and the two before; marks for every test
  already written (Week 4, Week 8, End of Term). The current term's next exam
  is still to come, so "missing results" tracking shows too.
- SBA task marks for Forms 1–3 (earlier forms complete, the current form
  part-way).
- Daily registers for the last 15 school days.

Everything is saved through the app's own services (the same code the
screens use), so it looks exactly like real data. The same school is made
every time (fixed random seed).

Not filled (start empty, you can add things live during a demo): stores,
transport, timetable generator, admissions, guidance notes, awards.

AI tools: they use the AI server and the real school's AI access list. They
work for you (your real account) but not for the demo logins.

## One-time set-up (school computer)

1. Run **`deploy-demo-mode.bat`**. It:
   - creates the Firestore database `demo` if it is missing (same location as
     the real one),
   - deploys the rules to **both** databases (`firebase.json` now lists both),
   - gives the demo database the same indexes as the real one: it reads the
     real database's live indexes, joins them with `firestore.indexes.json`
     (`scripts/demo-indexes.mjs` → `firestore.demo.indexes.json`) and deploys
     them to `demo` only. The real database's indexes are not touched,
   - tests and deploys the Cloud Function `demoSetup`.
2. Run **`push-demo-mode.bat`** to save the code to GitHub (it also includes
   the SBA transfer work, if that was not pushed yet), then publish the site
   as usual.

> From now on `firebase deploy --only firestore:rules` deploys to both
> databases. It fails if the `demo` database does not exist — run
> `deploy-demo-mode.bat` once first. Do not run a plain
> `firebase deploy --only firestore`: deploy rules with `firestore:rules`, and
> demo indexes with this script. If you add an index to the real database
> later, run `deploy-demo-mode.bat` again so the demo gets it too.

## Files

| File | What it does |
|---|---|
| `client/lib/demoMode.ts` | The switch, the demo school's name, demo logins |
| `client/lib/firebase.ts` | Opens the `demo` database in demo mode |
| `client/lib/school.ts` | The school's name in one place (real or demo); used by pages, PDFs, SMS |
| `client/lib/schoolLogo.ts`, `client/assets/demo-school-logo.png` | The demo crest |
| `client/components/DemoBanner.tsx` | The purple bar |
| `client/pages/admin/DemoMode.tsx` | Admin → Demo mode |
| `client/services/demo/demoApi.ts` | Calls the Cloud Function |
| `client/services/demo/demoPlan.ts` | What the demo school contains (names, marks…), pure |
| `client/services/demo/demoSeeder.ts` | Saves it through the app services |
| `client/services/smsService.ts`, `smsHistoryService.ts` | No SMS in demo mode |
| `client/lib/face/faceApi.ts` | Face recognition off in demo mode |
| `client/services/portalApi.ts` | Portals read the demo database |
| `sms-functions/functions/src/demo/demoSetup.js` | Cloud Function: checks you are a real admin; prepare / reset the demo database |
| `sms-functions/functions/src/demo/staff.js` | The demo staff and logins |
| `firebase.json` | Rules for both databases; indexes file for the demo database |
| `scripts/demo-indexes.mjs`, `firestore.demo.indexes.json` | The demo database's indexes, copied from the real database |
| `client/services/demo/demoSeeder.spec.ts` | Test: loads the whole demo school (in-memory database) |
| `firestore-tests/demo.rules.emulator.ts` | Same against the real rules (`pnpm test:rules`) |
| `sms-functions/functions/src/demo/demo.selftest.js` | Staff and logins checks |
