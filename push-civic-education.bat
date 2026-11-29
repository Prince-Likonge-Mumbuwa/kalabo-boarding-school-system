@echo off
rem Commits and pushes Civic Education: the teaching guide, its two ECZ layouts (ECSEOL scenario items for Forms,
rem the 2030/1 paper for Grades), the paper check for Civic, and three syllabus-reader fixes. Also includes the earlier
rem rounds if not yet pushed. See CIVIC_EDUCATION_STUDY.md. No new packages to install. Output: push-civic-education.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-civic-education.log"
set "BRANCH=mnakwebwa-contribution"
echo Push civic education  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving Civic Education to GitHub...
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
git add -- ai-server/src client/components/ai/figures public/geo/history-places.json CIVIC_EDUCATION_STUDY.md ADDITIONAL_MATHS_HISTORY_AGRIC_STUDY.md SYLLABUS_READER.md push-maths-history-agric.bat push-agric-diagrams-checks.bat push-art-design.bat push-civic-education.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI tools: Civic Education guide, ECSEOL and 2030/1 layouts, paper check and reader fixes" -m "civicEducationGuide.ts: an entry for each of the 83 sub-topics of the 2024 syllabus plus five Grade 12 topics, from the syllabus, the CDC teaching modules, the ECZ ECSEOL Assessment Schemes (April 2026) and 25 ECZ papers 2016-2026. eczStyle.ts: Civic Education was using the general humanities style; it now has the ECSEOL 3011 scenario items (Elements of Construct, tasks (a) or (b)) for Form classes and the 2030/1 paper for Grade classes. studyCheck.ts: scenario, task choice, multiple choice by class, essay points and future dates." -m "SyllabusParser.ts: competences printed with a sub-topic's code or the next topic's code, and stray letters in names, are read correctly (Civic Education 86 to 96 competences; Hospitality and French also corrected). 15 new tests." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p7NWBtQag5gWsG5Njc" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-civic-education.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-civic-education.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
