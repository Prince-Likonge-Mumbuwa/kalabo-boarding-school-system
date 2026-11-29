@echo off
rem Commits and pushes Additional Mathematics, History and Agricultural Science: three teaching guides,
rem their ECZ question styles and test layouts, and four syllabus-reader fixes.
rem See ADDITIONAL_MATHS_HISTORY_AGRIC_STUDY.md. No new packages to install. Output: push-maths-history-agric.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-maths-history-agric.log"
set "BRANCH=mnakwebwa-contribution"
echo Push maths history agric  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving Additional Mathematics, History and Agricultural Science to GitHub...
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
git add -- ai-server/src ADDITIONAL_MATHS_HISTORY_AGRIC_STUDY.md SYLLABUS_READER.md push-maths-history-agric.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI tools: Additional Mathematics, History and Agricultural Science guides and ECZ styles" -m "additionalMathsGuide.ts, historyGuide.ts, agricultureGuide.ts: one entry per sub-topic of the 2024 CDC syllabi (what to know, a lesson activity, common mistakes, how ECZ asks it), from 49 ECZ papers 2016-2026, plus the topics the ECZ papers still test that the new syllabi dropped (binomial expansion, permutations, radians; Southern African and European history), found by name only." -m "eczStyle.ts: Additional Mathematics told apart from Mathematics (no multiple choice, questions numbered straight through, EITHER/OR last question, worked keys); History stimulus and essay layout; Agricultural Science figure-led Section A and Section B with a choice. guideKit.ts: a sub-topic name beats a code from an older syllabus. workPlan.ts: methods and farm risks." -m "SyllabusParser.ts: codes misprinted with a space or the letter I are read; a sub-topic printed without its code no longer joins the page before; a topic with no heading is named; capitalised scrambled words are repaired. 21 new tests." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p7NWBtQag5gWsG5Njc" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-maths-history-agric.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-maths-history-agric.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
