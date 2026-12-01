@echo off
rem Commits and pushes the AI server autostart: a supervisor that keeps the AI server and ChromaDB
rem running, a Windows scheduled task that starts it when the computer turns on, and the
rem install, restart, stop, start and status buttons. See AI_SERVER_AUTOSTART.md.
rem Output: push-ai-autostart.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-ai-autostart.log"
set "BRANCH=mnakwebwa-contribution"
echo Push AI server autostart  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the AI server autostart to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
echo ==== type check (ai-server)>>"%LOG%"
pushd ai-server
call npm run typecheck>>"%LOG%" 2>&1
set "TSERR=%ERRORLEVEL%"
popd
if not "%TSERR%"=="0" goto :typefailed
git add -- ai-server/scripts/supervisor.mjs ai-server/scripts/ai-server-control.ps1 ai-server/install-ai-autostart.bat ai-server/uninstall-ai-autostart.bat ai-server/start-ai-server.bat ai-server/restart-ai-server.bat ai-server/stop-ai-server.bat ai-server/ai-server-status.bat AI_SERVER_AUTOSTART.md push-ai-autostart.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI server: start with Windows, restart by itself, easy controls" -m "The old start-ai-server.bat ran the server in a console window from the Startup folder: closing the window stopped it (exit 3221225786) and it only started after sign-in. Now a scheduled task (SYSTEM, at start-up) runs scripts/supervisor.mjs, which starts ChromaDB then the server, checks /api/health every minute and restarts both when either stops or hangs. Logs rotate at 5 MB; ChromaDB has its own log." -m "scripts/ai-server-control.ps1 with install / start / stop / restart / status / uninstall buttons (.bat, run as administrator)." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p3ZkFPPC6Gvy9PSymg" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%.
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:typefailed
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-ai-autostart.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-ai-autostart.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
