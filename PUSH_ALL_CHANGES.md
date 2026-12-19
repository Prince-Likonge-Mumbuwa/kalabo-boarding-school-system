# Push all changes

`push-all-changes.bat` commits and pushes every change from all seven rounds in one commit, to branch `mnakwebwa-contribution`:

1. Diagram variety and topic lock
2. Examiner figures (circle kits, unused letters removed)
3. Biology diagrams round 2
4. Geography map extracts
5. Mathematics kits
6. Vectors kit
7. Biology diagrams round 3

## How to use
1. Open the project folder (`kalabo-boarding-school-github`).
2. Double-click `push-all-changes.bat`. The window stays open at the end so you can read the result.
3. Restart the AI server: `ai-server\restart-ai-server.bat`.

You don't need the seven single push files any more. They are still there if you want to push one round on its own.

## What it does, step by step
- Checks you are on `mnakwebwa-contribution`. If not, it stops and changes nothing.
- Brings in the latest version of that branch from GitHub (fast-forward only, so it never overwrites anything).
- Adds the 53 files from all the rounds (the 51 changed files, this note and the script itself). A file that isn't there is skipped and listed in the log.
- Refuses to commit any `.env` or `ai-server/storage` file.
- If everything was already committed, it just pushes.
- Writes everything to `push-all-changes.log`.
