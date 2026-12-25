@echo off
rem Commits and pushes the check that stops question papers showing the answers they ask for. See GIVEAWAY_CHECK.md.
rem New files: ai-server/src/services/figures/giveaways.ts and giveaways.spec.ts.
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server.
rem Output: push-giveaway-check.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-giveaway-check.log"
set "BRANCH=mnakwebwa-contribution"
echo Push giveaway check  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the answers-given-away check to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- ai-server/src/services/figures/giveaways.ts ai-server/src/services/figures/giveaways.spec.ts ai-server/src/services/figures/process.ts ai-server/src/routes/teacher.ts GIVEAWAY_CHECK.md push-giveaway-check.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Question papers never show the answer they ask for: images, truth tables, energy values, angles and word labels" -m "giveaways.ts reads each figure in the question paper with its question and the key: hides the lens image and rays the learner must draw, blanks the truth table to complete, letters a printed delta H or activation energy that is asked for, replaces a value written in an asked angle with x, and letters a word label that is the key answer. The marking key keeps the complete figure. Runs in processFigures after letter pruning; the teacher sees a status line." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not commit. See push-giveaway-check.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
