# School calendar (term opening and closing dates)

## The problem it fixes
The system used fixed months for the terms (Term 1 = Jan–Apr, Term 2 = May–Aug,
Term 3 = Sep–Jan). It had no idea when schools really open or close, so after
schools closed in December the dashboard kept counting: "Week 15".

## What the admin does
**Settings → School calendar (term dates)** (admins only).
Pick the year (last year, this year, next year) and enter, for each term, the
**opening date** and the **closing date**. Press **Save school calendar**.

- A term left empty keeps the old fixed months, so nothing breaks if a year is
  not filled in.
- The card checks the dates before saving: both dates needed, closing after
  opening, and no term opening before the previous one closes (also across the
  new year: Term 1 2027 must open after Term 3 2026 closes).
- The green/amber line at the top shows what the system thinks today is,
  e.g. "Term 3 2026 — schools closed. Term 1 2027 opens Mon 12 Jan 2027".

## How the system uses the dates
- **Current term** = the latest term that has opened. After a term closes it
  stays the current term (results, report cards, SMS still go to it) until the
  next term's opening day. So with Term 1 2027 set to open on 12 January, the
  system stays on Term 3 2026 over the holiday, then switches on 12 January.
- **Week of the term** counts from the opening day, and stops at the last week.
- **Schools closed**: after the closing date the admin dashboard shows
  "Schools closed · Term 1 2027 opens …" instead of a week number, and the
  teacher dashboard shows "Schools closed".

## Files (where things live)
| File | What it does |
|---|---|
| `client/utils/academicTerm.ts` | The term rules. Reads the admin's dates first, falls back to the fixed months. Works out the current term, the week, open/closed. No Firebase in it. |
| `client/utils/academicTerm.spec.ts` | Tests for the rules above (run with vitest). |
| `client/services/schoolCalendarService.ts` | Reads and saves the calendar in Firestore `system/school_calendar`; keeps a copy in the browser so the right term shows at once when the app opens. |
| `client/components/app/SchoolCalendarSync.tsx` | Invisible. After sign-in it fetches the latest calendar and hands it to the whole app; checks again every 30 minutes. Mounted in `App.tsx`. |
| `client/components/settings/SchoolCalendarCard.tsx` | The card in Settings where the admin enters the dates. |
| `client/hooks/useAcademicTerm.ts` | React hook for pages; now redraws when the calendar arrives and tells pages if schools are closed. |
| `client/services/nerveCentre.ts`, `client/hooks/useNerveCentre.ts`, `client/components/nerve/NervePanels.tsx`, `client/pages/AdminDashboard.tsx` | The admin dashboard timeline: shows "Schools closed" and the next opening date. |
| `client/pages/TeacherDashboard.tsx` | Term chip shows "Schools closed". |

## Firestore
Document `system/school_calendar`:
```
{ years: { "2026": { term1: { start: "2026-01-13", end: "2026-04-10" }, term2: {...}, term3: {...} },
           "2027": { term1: {...} } },
  updatedBy, updatedByName, updatedAt }
```
The existing rules already allow any signed-in user to read `system/*` and only
admins to write it, so **no rules deploy is needed**. Demo mode has its own
database, so the demo school has its own calendar.

## Good to know
- Changing the dates of the term you are in changes which term new marks and
  registers are saved under. Set them carefully.
- Mid-term breaks and public holidays are not part of this; they stay in the
  holidays list the dashboard already shows.
