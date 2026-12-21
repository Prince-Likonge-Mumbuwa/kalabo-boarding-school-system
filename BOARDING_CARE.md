# Boarding care: hostel tutors, Boarding Master and Assistant

Builds on BOARDING_AND_REPEATERS.md (hostels, boarders, auto allocation).

## Who does what

| Person | Sees | Can do |
|---|---|---|
| Hostel tutor | Only the hostel(s) where they are the tutor | Bed numbers, bed checks, sick bay and exeats, welfare notes, SMS to guardian |
| Assistant Boarding Master | Every hostel, plus the overview of all hostels | Everything a tutor can do, in any hostel (covers when a tutor is away) |
| Boarding Master | Same as the Assistant | Same, plus add, edit and close hostels and choose their tutors |
| Admin | Same as the Boarding Master, from Admissions & Classes -> Boarding | Everything; also appoints the Boarding Master and Assistant |
| Guidance officer | Guidance & Counselling -> Hostel referrals | Reads only the notes a tutor marked "Refer to guidance" |

Appointing: Admin -> Teacher roles -> "Boarding Master" / "Assistant Boarding Master".
There is one of each at a time; appointing a new one ends the old one (kept in history).
A tutor is set on the hostel itself (Boarding -> hostel -> Tutor).

Teachers with any of these duties get a menu item: "My Hostel" (tutor) or "Boarding" (Master/Assistant)
at /dashboard/teacher/hostel.

## What is on the page

1. **Boarders** - each boarder with bed number (editable, warns about two boarders on one bed), health notes and allergies,
   guardian phone, whether they are in sick bay or on exeat, and buttons: Sick bay, Exeat, Note, SMS.
2. **Bed checks** - "Start bed check now" lists every boarder; anyone in sick bay or on exeat is already Excused.
   Tap In bed / Absent / Excused (with a reason). Marks save by themselves as you go, so a dropped connection does not lose them,
   and starting again continues the unfinished check. Finish needs everyone marked.
   Afterwards each absent boarder needs a follow-up: "Found" (with what happened) or "Still missing".
   Boarders absent in 2 or more of the last 5 checks are listed as a pattern to look into.
3. **Sick bay & exeats** - who is away now, since when, back by when; overdue exeats are red. "Mark back" when they return.
4. **Welfare notes** - private notes by category (health, homesick, bullying, discipline, property, other).
   "Refer to guidance" sends the note to the guidance officer.
5. **SMS to guardian** - short message (300 characters) with ready templates (unwell, please collect, general),
   sent to the guardian phone on the learner's record.

**Overview (Master, Assistant, Admin)**: boarders still missing after a bed check, overdue exeats, and a table of every hostel -
tutor, last bed check (flagged if more than 3 days ago), how many are in sick bay or on exeat.

## Files

| File | What it does |
|---|---|
| client/services/boardingCare.ts | Pure rules, no Firebase: who may do what, leave (away/overdue), bed check counts, repeat absentees, SMS templates. Tested in boardingCare.spec.ts |
| client/services/boardingCareService.ts | Reads and writes Firestore: role appointments, boarders of a hostel, bed numbers, bed checks, leave, welfare notes, referrals, guardian SMS. Tested in boardingCareService.spec.ts |
| client/hooks/useBoardingAccess.ts | Works out the signed-in teacher's boarding duties (tutor of which hostels, Master, Assistant) |
| client/pages/teacher/MyHostel.tsx | The teacher page: tutors see their hostel(s); Master/Assistant get Overview, any hostel, and Manage hostels |
| client/components/boarding/HostelCare.tsx | The four tabs above and the Sick bay / Exeat / Note / SMS dialogs. Tested in HostelCare.spec.tsx |
| client/components/boarding/BoardingOverview.tsx | The all-hostels overview |
| client/components/boarding/ReferralsPanel.tsx | Guidance & Counselling -> Hostel referrals |
| client/components/boarding/BoardingWorkspace.tsx | Admin's Boarding tab; now also shows the overview and "Look after a hostel" |
| client/components/admissions/TeacherRolesSection.tsx | Appoint Boarding Master and Assistant |
| client/components/DashboardLayout.tsx, client/App.tsx | Menu item and route |
| firestore.rules | Who may write hostels and the records under them (below) |
| sms-functions/functions/src/lib/requireSmsSender.js | SMS server check: a teacher may text only the guardian of one boarder in a hostel they tutor, or any boarder if Master/Assistant. Admin unchanged |
| sms-functions/functions/src/http/sendAnnouncement.js | Uses that check instead of "admin only" |

## Where the records live (Firestore)

All under the hostel, so the rules can check "is this the tutor of this hostel":

- `hostels/{hostelId}/bed_checks/{id}` - one bed check: who did it, when, and a mark for each boarder
- `hostels/{hostelId}/leave/{id}` - sick bay or exeat, from, until, returned
- `hostels/{hostelId}/welfare_notes/{id}` - private notes; category `referral` is visible to guidance
- `staff_roles/{teacherId}__boarding-master` and `__boarding-assistant` - appointments
- `learners/{id}.bedNumber` - bed number

## Deploy (after pushing)

1. `deploy-firestore-rules.bat` - new rules for hostels, bed checks, leave and welfare notes. Without it tutors get "permission denied".
2. `deploy-sms-and-portal.bat` - lets tutors send the guardian SMS. Without it only admin can send.

## Not built yet

- Prefects doing bed checks (prefects have no accounts).
- Face-scan bed checks with the Tick attendance camera.
