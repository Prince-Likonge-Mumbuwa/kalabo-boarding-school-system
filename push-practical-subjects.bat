@echo off
rem Commits and pushes the Design and Technology, Food and Nutrition and Hospitality Management
rem alignment for the AI tools: subject guides, ECZ styles and syllabus-reader fixes.
rem See PRACTICAL_SUBJECTS_STUDY.md. Also includes the Accounts and Commerce work if it was not pushed yet.
rem No new packages to install. Output: push-practical-subjects.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-practical-subjects.log"
set "BRANCH=mnakwebwa-contribution"
echo Push practical subjects  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the Design and Technology, Food and Nutrition and Hospitality work to GitHub...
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
git add -- ai-server/src PRACTICAL_SUBJECTS_STUDY.md push-practical-subjects.bat ACCOUNTS_COMMERCE_STUDY.md push-accounts-commerce.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI tools: align Design and Technology, Food and Nutrition and Hospitality Management" -m "The three subjects fell through to the Computer Studies question style. They now have ECZ styles (from 9 D&T and 5 Food and Nutrition papers; Hospitality, which has no paper yet, from its syllabus) and sub-topic guides for lesson plans, schemes of work, homework, remedial work, notes and tests (designTechGuide.ts, foodNutritionGuide.ts, hospitalityGuide.ts, with tests)." -m "Syllabus reader: ffi, ff and ffl ligatures and glyph-number text are decoded (fixes words in 18 syllabi and recovers a missed competence in History and in Civic Education); column headings, doubled words and words broken over two lines are tidied in names." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p7NWBtQag5gWsG5Njc" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-practical-subjects.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-practical-subjects.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
