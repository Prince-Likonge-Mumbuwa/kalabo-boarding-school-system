@echo off
rem Commits and pushes the Civic Education round: marks check, leaked answers, placeholder key points, guide rules, 13 new kits. See CIVIC_EDUCATION.md.
rem Server files only.
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server.
rem Output: push-civic-education-2.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-civic-education-2.log"
set "BRANCH=mnakwebwa-contribution"
echo Push Civic Education  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the Civic Education round to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- ai-server/src/services/generation/marksCheck.ts ai-server/src/services/generation/keyTasks.ts ai-server/src/services/generation/civicEducationGuide.ts ai-server/src/services/generation/civicRound.spec.ts ai-server/src/services/generation/figureBank/humanities.ts ai-server/src/services/figures/giveaways.ts ai-server/src/services/figures/process.ts ai-server/src/routes/teacher.ts CIVIC_EDUCATION.md push-civic-education-2.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Civic Education: marks that add up, no answers in the question, key points written out, ECZ-style questions and 13 new figure kits" -m "From 26 Civic Education papers and a real Form 2 test (57 marks for 50, the total written above Calculate the total, brief explanation placeholders). marksCheck reads section totals correctly and teacher.ts retries the repair once; hideTextLeaks takes a value the learner must calculate out of the question words; keyTasks rewrites placeholder marking points; the Civic guide asks for real distractors and ECZ short answers; figureBank adds commission and instrument timelines and concept diagrams with lettered blanks." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not commit. See push-civic-education-2.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
