# Repeaters at year transition, and boarding (hostels)

## 1. Learners who should repeat (Year Transition)
**Admin → Year Transition → step 3 (Learners) → "Check 2026 results".**

The rule (changed 23 Dec 2026): a learner is flagged when they **failed more than
five subjects** in the year (6 or more). A subject is failed when the learner's
**year average** in it is below 40% (grade 9, the only fail), taken over every
Week 4, Week 8 and End of Term test of Terms 1, 2 and 3 they wrote in that subject.
Absent / not-conducted marks are ignored.
(The first version flagged only learners who failed every test; that was too strict.)

- Flagged learners' **names are in red**, listed with the evidence
  ("Failed 6 of 9 subjects" and the subjects with their averages, e.g. "Maths 22%, Biology 31%"),
  get a red "Should repeat" badge in their class, and **Repeat is pre-selected**.
- Final-year (graduating) learners are flagged but not changed: that's the admin's call.
- Nothing happens until the admin runs the transition. Change anyone who should not repeat.
- It reads all of the year's results, so it runs only when the button is pressed.
- To change the number of subjects, edit `MAX_FAILED_SUBJECTS` in `client/services/repeatFlags.ts`.

### Telling parents, and their consent (before the transition)
After "Check results", the box **Tell parents before the transition** appears:

1. **Prepare parent notices** saves one notice per flagged learner (`repeat_notices/{year}_{learnerId}`,
   admin only) with a 6-character consent code. Pressing it again later adds newly flagged learners;
   existing notices keep their code, SMS history and answer.
2. **Print report** prints the class list for the admin (A4 landscape, or Save as PDF): learner (red),
   class, subjects failed with year averages, guardian and phone, SMS sent, the parent's answer,
   and columns for the parent's signature and date when they come to the office.
3. **Send SMS to N parents** (only when the admin presses it; shows an example first). The SMS gives
   the reason, asks the parent to come to the school office, and gives the Parent Portal address and code.
4. The parent's answer comes back two ways:
   - **Signed at the office**: the admin sets "Agreed (signed)" or "Not agreed" in the list.
   - **Parent Portal** (`/parent-portal`): after entering their phone number the parent sees
     "… is recommended to repeat", the failed subjects, and **I agree / I do not agree**, which needs
     the code from the SMS. An answer recorded at the office cannot be changed from the portal.
5. Everyone who has **not agreed** (no answer, or refused) shows **"Parent to come to the office"**.
   **SMS: come to the office** texts those parents. The admin decides after meeting them; nothing is blocked.

| File | What it does |
|---|---|
| client/services/repeatNotice.ts | Rules: consent codes, SMS wording, who must come to the office, counts. Tested in repeatNotice.spec.ts |
| client/services/repeatNoticeService.ts | Firestore: prepare, list, record consent, send SMS; and the two Parent Portal lookups |
| client/components/repeat/RepeatNoticesPanel.tsx | The "Tell parents" box in Year Transition |
| client/components/repeat/repeatReport.ts | The printed class list |
| client/components/repeat/PortalRepeatNotices.tsx | The notice and Agree buttons in the Parent Portal |
| client/services/portalDirect.ts, portalApi.ts | Portal calls `parentRepeatNotices` and `parentRepeatConsent` |
| sms-functions/functions/src/portal/portal.js | The `portal` Cloud Function: the two new actions |
| sms-functions/functions/src/portal/portalCore.cjs | Rebuilt app code the function runs (`npm run build:portal`) |
| firestore.rules | `repeat_notices`: admin only |


## 2. Boarding
Every learner is a **boarder** or a **day scholar** (`learners/{id}.boarding`).
Boarders have a hostel (`hostelId`, `hostelName`).

| Who | Where | What |
|---|---|---|
| Admin | Admissions & Classes → **Boarding** | Counts, hostels (add, edit, close, delete an empty one), mark any class |
| Admissions officer | Admissions → **Boarding**, and the admission form | Boarder / Day scholar for every new learner; mark any class |
| Form teacher | My Class → **Boarding** button | Mark their own class |

- **Hostels**: name, boys or girls, number of beds, optional hostel tutor (`hostels/{id}`).
- **Beds used are counted** from active boarders, never stored, so they can't go wrong:
  a learner who leaves, graduates or whose admission is cancelled frees the bed.
- **At admission**, Boarder / Day scholar is required. A boarder goes to the hostel of
  their sex with the **most free beds**; the officer can pick another. A full hostel
  can't take more (checked again when saving, so two officers can't take the last bed).
  If every hostel for that sex is full, the learner is still admitted, as a boarder
  with **no hostel yet**, and the screens say so.
- The admission slip and the "Learner admitted" screen show the boarding and hostel.
- The admin dashboard's Enrolment panel shows boarders, day scholars and "not set".
- Learners already in the system start as **not set**; mark them class by class
  ("Set the not set as: Day scholars / Boarders" does a whole class at once).

## Files
| File | What it does |
|---|---|
| `client/services/repeatFlags.ts` (+ `.spec.ts`) | The repeat rule (no Firebase) |
| `client/services/repeatFlagsLoader.ts` | Reads one year's results for the rule |
| `client/pages/admin/YearTransition.tsx` | "Learners who should repeat" panel and badges |
| `client/services/boardingPlan.ts` (+ `.spec.ts`) | Boarding rules: beds, hostel choice, counts (no Firebase) |
| `client/services/hostelService.ts` | Firestore: hostels, boarding status, bed checks on save |
| `client/components/boarding/BoardingWorkspace.tsx` | The Boarding screen |
| `client/components/boarding/ClassBoardingList.tsx` (+ `.spec.tsx`) | One class's boarder / day list (also the My Class window) |
| `client/services/admissionsService.ts`, `admissionsPlan.ts`, `types/admissions.ts` | Boarding and hostel at admission |
| `client/components/admissions/AdmissionsWorkspace.tsx`, `admissionSlip.ts` | The form, done screen, slip, officer Boarding tab |
| `client/pages/admin/workspaces/AdmissionsClasses.tsx`, `client/routes/adminWorkspaceRoutes.tsx` | Admin Boarding tab (/dashboard/admin/boarding) |
| `client/pages/teacher/MyClass.tsx` | Boarding button for form teachers |
| `client/pages/AdminDashboard.tsx`, `services/nerveCentre*.ts` | Boarders on the dashboard |
| `firestore.rules` | `hostels`: read by staff, written by the admin |

## After pushing
Run **deploy-firestore-rules.bat** once, or the admin can't create hostels (the new `hostels` rule).

See BOARDING_CARE.md for hostel tutors, the Boarding Master and Assistant, bed checks and welfare.
