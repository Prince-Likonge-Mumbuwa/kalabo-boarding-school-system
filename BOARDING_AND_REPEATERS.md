# Repeaters at year transition, and boarding (hostels)

## 1. Learners who should repeat (Year Transition)
**Admin → Year Transition → step 3 (Learners) → "Check 2026 results".**

The rule (changed 22 Dec 2026): a learner is flagged when they **failed more than
four subjects** in the year (5 or more). A subject is failed when the learner's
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
