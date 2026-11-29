@echo off
rem Commits and pushes the English Language and Literature in English work for the AI tools: subject guides,
rem ECZ question styles and test layouts, and two syllabus-reader fixes. See ENGLISH_LITERATURE_STUDY.md.
rem Also includes the earlier diagram work if it was not pushed yet.
rem No new packages to install. Output: push-english-literature.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-english-literature.log"
set "BRANCH=mnakwebwa-contribution"
echo Push English and Literature  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the English Language and Literature in English work to GitHub...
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
git add -- client/components/ai/figures ai-server/src ENGLISH_LITERATURE_STUDY.md push-english-literature.bat DESIGN_TECH_DIAGRAMS.md push-dt-diagrams-2.bat FOOD_HOSPITALITY_DIAGRAMS.md push-food-hospitality-diagrams.bat push-dt-diagrams.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI tools: English Language and Literature in English" -m "englishGuide.ts: about 35 kinds of English lesson matched to all 219 syllabus sub-topics by name (what to know, activity, common mistakes, how ECZ examines it), with rules for lesson plans, homework, schemes (the 6-period split), tests and notes. literatureGuide.ts: the 24 Literature sub-topics including Forms 3-4 text study, with rules that stop invented set-text quotations." -m "eczStyle.ts: ECZ styles for English 1121 (composition, directed writing from notes, transformations, comprehension, summary) and Literature 2011 (devices on an unseen piece, context questions, EITHER/OR essays), and their own test sections. Work plan suggests language teaching methods." -m "Syllabus reader: Form-range codes (3-4.1.1.1) are kept and given to Forms 3 and 4, so Literature Forms 3-4 are read; no false correction of Particle to Article. Checked on every syllabus: only Literature and that English correction change. 11 new tests." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p7NWBtQag5gWsG5Njc" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-english-literature.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-english-literature.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
