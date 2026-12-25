@echo off
rem Commits and pushes the Physics drawing fixes (voltmeter labels, pulley effort). See PHYSICS_CHEMISTRY_DRAWINGS.md.
rem Client drawing files only.
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server.
rem Output: push-physics-drawings.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-physics-drawings.log"
set "BRANCH=mnakwebwa-contribution"
echo Push physics drawings  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the Physics drawing fixes to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- client/components/ai/figures/render/circuit.ts client/components/ai/figures/render/machine.ts PHYSICS_CHEMISTRY_DRAWINGS.md push-physics-drawings.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Physics drawings: voltmeter names clear of their wires, pulley effort arrow clear of the load" -m "Audit of every Physics and Chemistry figure type; the two faults found are fixed in render/circuit.ts and render/machine.ts." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%.
echo  NEXT: restart the AI server (ai-server\restart-ai-server.bat).
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-physics-drawings.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
