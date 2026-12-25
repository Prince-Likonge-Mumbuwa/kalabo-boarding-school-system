@echo off
rem Commits and pushes fresh, checked Physics and Chemistry figure kits for every paper. See SCIENCE_KITS.md.
rem New files: ai-server/src/services/generation/scienceKits.ts and scienceKits.spec.ts.
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server.
rem Output: push-science-kits.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-science-kits.log"
set "BRANCH=mnakwebwa-contribution"
echo Push science kits  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the Physics and Chemistry kits to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- ai-server/src/services/generation/scienceKits.ts ai-server/src/services/generation/scienceKits.spec.ts ai-server/src/services/generation/variety.ts ai-server/src/services/generation/figures.ts SCIENCE_KITS.md push-science-kits.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Physics and Chemistry: fresh figure kits for every paper, each checked by the server, and the fixed examples swapped out" -m "scienceKits.ts makes circuits, lenses, glass blocks, instruments (vernier, micrometer, CRO), waves, levers, transformers, logic gates and decay curves for Physics, and coded Periodic Tables, atoms, dot-and-cross, energy profiles, chromatograms, displayed formulae (isomers, series, esters), lattices, change of state, particles, metals in acid, rusting and gas preparation for Chemistry. Each figure goes through checkPhysics.ts / checkChemistry.ts and the key gets the checker answers. figures.ts swaps the 23 fixed examples for kit figures of the same kind; Science 5124 gets both sets." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not commit. See push-science-kits.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
