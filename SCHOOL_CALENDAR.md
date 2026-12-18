# School calendar (term opening and closing dates)

## The problem it fixes
The system used fixed months for the terms (Term 1 = Jan–Apr, Term 2 = May–Aug,
Term 3 = Sep–Jan). It had no idea when schools really open or close, so after
schools closed in December the dashboard kept counting: "Week 15".

## Built in: the Ministry of Education calendar (2026–2030)
`client/utils/academicTerm.ts` has the Ministry's Early Childhood, Primary and
Secondary School Calendar 2026–2030 built in (`MINISTRY_CALENDAR`). Any term
the admin has not set uses these dates, so the system is right even if nobody
touches Settings.

| Year | Term 1 | Term 2 | Term 3 |
|---|---|---|---|
| 2026 | Mon 12 Jan – Fri 10 Apr | Mon 11 May – Fri 7 Aug* | Mon 7 Sep – Fri 4 Dec |
| 2027 | Mon 11 Jan – Fri 9 Apr | Mon 10 May – Fri 6 Aug* | Mon 6 Sep – Fri 3 Dec |
| 2028 | Mon 10 Jan – Fri 7 Apr | Mon 8 May – Fri 4 Aug* | Mon 4 Sep – Fri 1 Dec |
| 2029 | Mon 8 Jan – Fri 6 Apr | Mon 7 May – Fri 3 Aug* | Mon 3 Sep – Fri 30 Nov |
| 2030 | Mon 14 Jan – Fri 12 Apr* | Mon 13 May – Fri 9 Aug* | Mon 9 Sep – Fri 6 Dec |

\* Worked out, not read: the copy of the calendar found online showed Term 1
and Term 3 (and Term 1 closing only up to 2029). The missing dates follow the
calendar's own rules (every term 89 days, 30-day holidays), and they match
the 2026 reopening on 11 May. Check them against the Ministry's circular.
When the Ministry publishes changes, edit `MINISTRY_CALENDAR` (one place).

Order of precedence for each term: **admin's dates → Ministry calendar → old fixed months**.

## What the admin does
**Settings → School calendar (term dates)** (admins only).
Pick the year (last year, this year, next year) and enter, for each term, the
**opening date** and the **closing date**. Press **Save school calendar**.

- A term left empty follows the Ministry calendar (shown under each term).
  **Fill in the Ministry dates to edit them** copies them into the boxes so the
  school can change a date (e.g. a later opening) and save.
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
