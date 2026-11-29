@echo off
rem Commits and pushes the second set of Design and Technology diagrams: every figure type found in the
rem 2016-2025 D&T papers (tools, fittings, joints, electronics, structures, signs, Part III orthographic drawings).
rem See DESIGN_TECH_DIAGRAMS.md. Also includes the earlier diagram work if it was not pushed yet.
rem No new packages to install. Output: push-dt-diagrams-2.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-dt-diagrams-2.log"
set "BRANCH=mnakwebwa-contribution"
echo Push D and T diagrams 2  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the second set of Design and Technology diagrams to GitHub...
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
git add -- client/components/ai/figures ai-server/src DESIGN_TECH_DIAGRAMS.md push-dt-diagrams-2.bat FOOD_HOSPITALITY_DIAGRAMS.md push-food-hospitality-diagrams.bat push-dt-diagrams.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI figures: every Design and Technology figure type from the past papers" -m "20 new scenes and 3 new kinds, from a check of the 2016-2025 papers: screwdrivers, hammers, chisels, marking knife, combination square, saws (rip, cross-cut, coping), tin snips, pincers, countersink bit, machine vice; hinges, rivets, nuts and bolts; T-halving and lap joints, cross-head screws; circuit symbols chart and transistor circuits; frame structures, car brake, windlass; safety signs and the recycling symbol; Part III solids in first-angle orthographic projection, dimensioned and drawn to scale from the labels." -m "figures.ts: D&T scene list and how to set Part III questions on the drawings. check.ts: symbol and sign charts checked against their items; letters on Part III dimensions." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p7NWBtQag5gWsG5Njc" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-dt-diagrams-2.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-dt-diagrams-2.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
