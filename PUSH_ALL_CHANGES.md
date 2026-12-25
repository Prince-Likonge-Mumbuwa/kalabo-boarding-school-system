# Push all changes

`push-all-changes.bat` commits and pushes every change in one commit, to branch `mnakwebwa-contribution`.

**Assessment tool (AI figures)**
1. Diagram variety and topic lock
2. Examiner figures (circle kits, unused letters removed)
3. Biology diagrams round 2
4. Geography map extracts
5. Mathematics kits
6. Vectors kit
7. Biology diagrams round 3
8. Geography map work 2
9. Physics and Chemistry kits
10. Answers-given-away check
11. Biology diagrams round 4
12. Physics drawing fixes

**School system**
13. Learners to repeat and the **Repeat Consultation** (after Term 3 results are published; Year Transition waits until it is concluded). See `BOARDING_AND_REPEATERS.md`.
14. **Boarding**: hostels, boarder or day scholar at admission, automatic hostel. See `BOARDING_AND_REPEATERS.md`.
15. **Boarding care**: hostel tutors (My Hostel), Boarding Master and Assistant, bed checks, sick bay, exeats, welfare notes, guardian SMS. See `BOARDING_CARE.md`.
16. **Deploy fix**: the Firestore index the SMS retry worker needs (`firestore.indexes.json`, collection `messages`: status + attempts).

## How to use
1. Open the project folder (`kalabo-boarding-school-github`).
2. Double-click `push-all-changes.bat`. The window stays open at the end so you can read the result.
3. Then, in this order:
   - `deploy-firestore-rules.bat`: the security rules for hostels, bed checks, sick bay and exeats, welfare notes and the repeat consultation. Without it these screens say "permission denied".
   - `deploy-sms-and-portal.bat`: lets hostel tutors send the guardian SMS and parents answer the repeat notice on the Parent Portal.
   - Restart the AI server: `ai-server\restart-ai-server.bat`.

You don't need the single push files (`push-boarding-repeaters.bat`, `push-maths-kits.bat` and the others) any more. They are still there if you want to push one round on its own. `push-boarding-repeaters.bat` also runs the boarding and repeat tests first, if you want that check.

## What it does, step by step
- Checks you are on `mnakwebwa-contribution`. If not, it stops and changes nothing.
- Brings in the latest version of that branch from GitHub (fast-forward only, so it never overwrites anything).
- Deletes `client/components/repeat/RepeatNoticesPanel.tsx`, an early version that was replaced by the Repeat Consultation page.
- Adds the files from all the rounds. A file that isn't there is skipped and listed in the log.
- Refuses to commit any `.env` or `ai-server/storage` file.
- If everything was already committed, it just pushes.
- Writes everything to `push-all-changes.log`.
