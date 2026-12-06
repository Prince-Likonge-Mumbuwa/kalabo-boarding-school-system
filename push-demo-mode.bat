@echo off
rem Commits and pushes demo mode (DEMO_MODE.md) - and the SBA transfer work
rem (SBA_TRANSFERS.md) if it was not pushed yet. Runs the tests first.
rem Deploy to Firebase separately with deploy-demo-mode.bat.
rem Output: push-demo-mode.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-demo-mode.log"
set "BRANCH=mnakwebwa-contribution"
echo Push demo mode  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving demo mode to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
echo ==== tests>>"%LOG%"
call pnpm exec vitest --run client/services/demo/demoSeeder.spec.ts client/services/sbaTransfer.spec.ts>>"%LOG%" 2>&1
if errorlevel 1 goto :testfailed
git add -A -- client firebase.json firestore.indexes.json firestore.demo.indexes.json scripts/demo-indexes.mjs firestore-tests sms-functions/functions/index.js sms-functions/functions/package.json sms-functions/functions/src/demo DEMO_MODE.md SBA_TRANSFERS.md push-sba-transfers.bat push-demo-mode.bat deploy-demo-mode.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Demo mode: an admin switches one browser to a made-up school to demonstrate the system" -m "The browser then uses the separate Firestore database 'demo' (lib/firebase.ts); the real database is never touched. Admin - Demo mode: switch (Cloud Function demoSetup prepares the demo staff, demo logins and the admin), Load demo data (8 classes, ~240 learners, 21 teachers, departments and HoDs, exam set-up, marks for every test written this year, SBA tasks, 15 days of registers, all through the app services), Reset, Exit. Purple bar on every page. School name and crest from lib/school.ts (Sunrise Secondary School in demo). No SMS and no face recognition in demo mode; portals read the demo database." -m "firebase.json deploys the rules and indexes to both databases." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p3daBfKCZZ76yTQsn4" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%. Now run deploy-demo-mode.bat if you have not yet.
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:testfailed
echo  STOPPED: a test failed. Nothing was committed. See push-demo-mode.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-demo-mode.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
