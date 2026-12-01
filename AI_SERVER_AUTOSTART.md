# AI server: starts with the computer, easy to restart

1 December 2026.

## What was wrong

`ai-server\start-ai-server.bat` sat in the Windows Startup folder and ran the
server inside a console window. The log shows the server starting correctly every
time (all ✓), then stopping with exit code **3221225786**. That is Windows'
code for "the console window was closed, or Ctrl+C was pressed". So:

- closing that window (or pressing Ctrl+C in it) stopped the AI server;
- the Startup folder only runs **after someone signs in**, so after a power cut
  or a Windows Update restart the server stayed off until you logged in;
- it could not tell when the server was running but stuck.

## What runs it now

A Windows **scheduled task** called **Kalabo AI server**, run as the SYSTEM account
**when the computer turns on** (30 seconds after start-up, no sign-in needed, no
window). It runs `ai-server\scripts\supervisor.mjs`, which:

1. starts ChromaDB and waits until it answers;
2. starts the AI server and waits until `http://localhost:5050/api/health` answers;
3. checks that address every minute. If either program stops, or the server
   stops answering for 3 minutes, it restarts both (5 s, then longer if it keeps
   failing, up to 2 minutes);
4. clears an old copy that still holds port 5050 or 8100, and never runs twice.

If the supervisor itself ever stops, Windows starts it again (every minute).
The task keeps running on battery and has no time limit (Windows' default stops a task after 3 days).

## The buttons (in the `ai-server` folder; each asks for administrator rights)

| Double-click | When |
|---|---|
| `install-ai-autostart.bat` | **Once.** Sets up the task, removes the old Startup shortcut, makes sure the Cloudflare tunnel service starts with Windows, and starts the server. |
| `restart-ai-server.bat` | After changing `.env`, after pulling new code, or when teachers report a problem. |
| `ai-server-status.bat` | Is it running? Shows the server, ChromaDB, the Cloudflare tunnel and the last log lines. |
| `stop-ai-server.bat` | Stop it (for example before `npm run dev` in VS Code, which uses the same ports). |
| `start-ai-server.bat` | Start it again after stopping (it also starts by itself when the computer turns on). |
| `uninstall-ai-autostart.bat` | Undo the setup. |

## Logs

| File | What |
|---|---|
| `ai-server\storage\ai-server.log` | The supervisor (`[supervisor]` lines: started, stopped, restarted) and the server (`[server]`). |
| `ai-server\storage\chroma.log` | ChromaDB, kept apart because it writes a lot. |

Each is kept under 5 MB; the previous one is kept as `.log.1`.

## Files

| File | What it does |
|---|---|
| `ai-server\scripts\supervisor.mjs` | **New.** Starts and watches ChromaDB and the server (described above). |
| `ai-server\scripts\ai-server-control.ps1` | **New.** Installs, starts, stops, restarts the task and shows the status. The .bat files call it. |
| `ai-server\*.bat` | The six buttons above. `start-ai-server.bat` is no longer the server's window; it starts the task. |

## Two things only you can do

- **Sleep:** a sleeping computer serves no one. Settings → System → Power →
  "When plugged in, put my device to sleep after" → **Never**.
- **Debugging in a window:** to watch the server live, run `stop-ai-server.bat`,
  then in the ai-server folder `node scripts\supervisor.mjs` (or `npm run dev`).
  Close it and run `start-ai-server.bat` when done.
