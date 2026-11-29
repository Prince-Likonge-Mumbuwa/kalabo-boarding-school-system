@echo off
rem Commits and pushes Religious Education (and Civic Education if not yet pushed): the teaching guides, their ECZ layouts
rem (ECSEOL for Forms, the old papers for Grades), the paper checks and the syllabus-reader fixes. Also includes the earlier
rem rounds if not yet pushed. See RELIGIOUS_EDUCATION_STUDY.md and CIVIC_EDUCATION_STUDY.md. No new packages to install. Output: push-religious-education.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-religious-education.log"
set "BRANCH=mnakwebwa-contribution"
echo Push religious education  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving Civic and Religious Education to GitHub...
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
git add -- ai-server/src client/components/ai/figures public/geo/history-places.json CIVIC_EDUCATION_STUDY.md RELIGIOUS_EDUCATION_STUDY.md ADDITIONAL_MATHS_HISTORY_AGRIC_STUDY.md SYLLABUS_READER.md push-maths-history-agric.bat push-agric-diagrams-checks.bat push-art-design.bat push-civic-education.bat push-religious-education.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI tools: Religious Education and Civic Education guides, ECSEOL and Grade 12 layouts, paper checks and reader fixes" -m "religiousEducationGuide.ts: an entry for each of the 60 sub-topics of the 2024 syllabus (all four religions, with the syllabus scripture references) plus the 2044 and 2046 papers, from the syllabus, the CDC modules, the ECSEOL Assessment Schemes (April 2026) and 22 ECZ papers. civicEducationGuide.ts: the 83 sub-topics plus five Grade 12 topics, from the syllabus, the modules, ECSEOL and 25 ECZ papers. eczStyle.ts: both subjects were using the general humanities style; each now has the ECSEOL scenario layout for Form classes and the old papers for Grade classes. studyCheck.ts: scenario, choice, multiple choice by class, essay points and future dates." -m "SyllabusParser.ts: competences printed with a sub-topic's code or another topic's code, and stray letters in names, are read correctly (Civic Education 86 to 96 competences; Religious Education, Hospitality and French also corrected). 28 new tests." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p7NWBtQag5gWsG5Njc" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-religious-education.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-religious-education.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
