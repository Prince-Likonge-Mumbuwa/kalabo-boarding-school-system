@echo off
rem Commits and pushes the second round for Additional Mathematics, History and Agricultural Science:
rem 14 farm diagrams, the solid of revolution, 55 history map places and the paper check (studyCheck.ts).
rem See ADDITIONAL_MATHS_HISTORY_AGRIC_STUDY.md. No new packages to install. Output: push-agric-diagrams-checks.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-agric-diagrams-checks.log"
set "BRANCH=mnakwebwa-contribution"
echo Push agric diagrams checks  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the farm diagrams, history places and paper check to GitHub...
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
git add -- ai-server/src client/components/ai/figures public/geo/history-places.json ADDITIONAL_MATHS_HISTORY_AGRIC_STUDY.md SYLLABUS_READER.md push-maths-history-agric.bat push-agric-diagrams-checks.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI tools: farm diagrams, solids of revolution, history map places and a paper check" -m "scenes/agric.ts: 14 Agricultural Science diagrams (ploughs, cultivator, four-stroke engine, ruminant stomach, hen digestive system, root systems, propagation, soil tests, crib, sprayer, hive, fish pond); Agriculture tests get them with their own figure guidance. graph.ts and check.ts: revolve draws a solid of revolution and the server works out its volume. history-places.json: 55 places from the 2024 syllabus and the ECZ papers." -m "studyCheck.ts: History, Agricultural Science and Additional Mathematics papers are measured (no multiple choice, figure letters, sources, essay points, working, answer lines), repaired and checked again before the teacher sees them. 14 new tests." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p7NWBtQag5gWsG5Njc" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-agric-diagrams-checks.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-agric-diagrams-checks.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
