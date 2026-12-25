# Repeaters (the repeat consultation), and boarding (hostels)

## 1. Learners who should repeat: the repeat consultation

### The rule
A learner is flagged when they **failed more than five subjects** in the year (6 or more).
A subject is failed when the learner's **year average** in it is below 40% (grade 9), taken over every
Week 4, Week 8 and End of Term test of Terms 1, 2 and 3 they wrote in that subject. Absent and
not-conducted marks are ignored. To change the number of subjects, edit `MAX_FAILED_SUBJECTS` in
`client/services/repeatFlags.ts`. Only learners still at school (status active) are flagged.

### The order of things
```
Term 3 results published  →  Repeat Consultation  →  consultation concluded  →  Year Transition
(Admin dashboard)            (flag, tell parents,                               (uses the outcomes)
                              answers, outcomes)
```

1. **Publish the Term 3 results** (Admin dashboard → Publish results). Until then the consultation
   cannot start, so every learner is judged on final marks. Once Term 3 is published the panel shows
   "Next: start the {year} repeat consultation".
2. **Admin → Repeat Consultation → "Check {year} results and start the consultation".** The flagged
   learners are saved, each with a 6-character consent code.
3. **Tell parents:**
   - **Print list**: A4, grouped by class: learner (red), subjects failed and the reason (each failed
     subject with its year average), and the outcome so far. **Download (Excel)** gives the same list.
   - **Print for parents' meetings**: adds guardian, phone, SMS, the parent's answer, the outcome, and
     columns for the parent's signature and date.
   - **Send SMS to N parents** (shows an example first). The SMS gives the reason, asks the parent to
     come to the school office, and gives the Parent Portal address and the code.
4. **Answers.** A parent either signs at the office (the admin sets **Agreed (signed)** / **Not agreed**)
   or answers on the **Parent Portal** with the code. Agreeing on the portal sets the outcome to
   *Repeats* by itself. Anyone who has not agreed and has no outcome shows **"Parent to come to the office"**;
   **SMS: come to the office** reminds them.
5. **Outcome** for every learner, recorded by the admin after the meeting (with an optional note):
   - **Repeats**
   - **Promoted (parent did not agree)**: the school accepts the parent's decision
   - **Transferring out**: the parent is taking the child to another school
6. **Check results again** (while open): after marks are corrected, newly flagged learners are added and
   those no longer flagged are taken off (shown at the bottom). Answers and codes are kept.
7. **Conclude consultation** (only when every learner has an outcome). It can be **reopened** if
   something changes before the transition. While concluded, nothing can be changed and the Parent
   Portal takes no more answers.
8. **Year Transition** checks the consultation for the closing year:
   - **open**: the transition will not run ("Conclude the repeat consultation first").
   - **none held**: the admin must tick "Run the transition without a repeat consultation" (e.g. a year
     with no results in the system).
   - **concluded**: in the Learners step, consulted learners are in red with "Failed 6 of 9 · Repeats";
     **Repeats** → set to *Repeat*, **Transferring out** → set to *Leaves school* (they become former
     learners, reason "Transferred out (parent did not agree to repeat)"), **Promoted** → promoted as
     normal. The admin can still change any learner.

### Where it is stored (Firestore, admin only)
- `repeat_consultations/{year}`: status open/concluded, who started and concluded it, when.
- `repeat_notices/{year}_{learnerId}`: the learner, failed subjects, guardian, consent code, SMS sent,
  the parent's answer, the outcome, the note, and `withdrawn` if no longer flagged.
The Parent Portal reaches these only through the `portal` Cloud Function (actions `parentRepeatNotices`,
`parentRepeatConsent`), which checks the SMS code.

### Files
| File | What it does |
|---|---|
| `client/services/repeatFlags.ts` (+ `.spec.ts`) | The repeat rule (no Firebase) |
| `client/services/repeatFlagsLoader.ts` | Reads one year's results for the rule |
| `client/services/repeatNotice.ts` (+ `.spec.ts`) | Consultation rules: outcomes, progress, conclude check, what the transition does, SMS wording, codes |
| `client/services/repeatNoticeService.ts` | Firestore: start, check again, answers, outcomes, conclude/reopen, SMS; Parent Portal lookups |
| `client/pages/admin/RepeatConsultation.tsx` (+ `.spec.tsx`) | The Repeat Consultation page (menu: Repeat Consultation) |
| `client/components/repeat/RepeatConsultationWorkspace.tsx` | Everything on that page |
| `client/components/repeat/repeatReport.ts` (+ `.spec.ts`) | The printed list, the parents' meeting list, the Excel list |
| `client/components/repeat/PortalRepeatNotices.tsx` (+ `.spec.tsx`) | The notice, Agree / Do not agree, and the outcome on the Parent Portal |
| `client/pages/admin/YearTransition.tsx` (+ `.spec.tsx`) | The consultation summary, outcomes filled in, the gate before running |
| `client/components/results/PublishResultsPanel.tsx` | "Next: start the repeat consultation" after Term 3 is published |
| `client/services/portalDirect.ts`, `portalApi.ts`, `client/pages/ParentPortal.tsx` | Parent Portal calls |
| `sms-functions/functions/src/portal/portal.js`, `portalCore.cjs` | The `portal` Cloud Function (portalCore.cjs is rebuilt with `npm run build:portal`) |
| `firestore.rules` | `repeat_consultations`, `repeat_notices`: admin only |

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

## Boarding files
| File | What it does |
|---|---|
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
1. **deploy-firestore-rules.bat**: the `hostels`, `repeat_consultations` and `repeat_notices` rules.
   Without it the admin can't create hostels or start a consultation.
2. **deploy-sms-and-portal.bat**: the `portal` function with the repeat notice actions. Without it
   parents can't answer on the Parent Portal (the office still works).

See BOARDING_CARE.md for hostel tutors, the Boarding Master and Assistant, bed checks and welfare.
