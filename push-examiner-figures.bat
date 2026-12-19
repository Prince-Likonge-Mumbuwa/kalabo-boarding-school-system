@echo off
rem Commits and pushes Examiner-level figures, round 1. See EXAMINER_FIGURES.md.
rem Fresh figure kits for every test (circle theorems, constructions, Venn, globes, graphs, maps, climate, pyramids);
rem only the parts a question asks about keep a letter; ECZ-style Biology questions; redrawn heart and microscope.
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server.
rem Output: push-examiner-figures.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-examiner-figures.log"
set "BRANCH=mnakwebwa-contribution"
echo Push examiner figures  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving examiner-level figures to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- ai-server/src/services/generation/variety.ts ai-server/src/services/generation/variety.spec.ts ai-server/src/services/generation/figures.ts ai-server/src/services/generation/prompts.ts ai-server/src/services/figures/letters.ts ai-server/src/services/figures/letters.spec.ts ai-server/src/services/figures/process.ts ai-server/src/services/figures/sceneCatalog.ts ai-server/src/routes/teacher.ts client/components/ai/figures/sceneCatalog.ts client/components/ai/figures/render/scenes/human1.ts client/components/ai/figures/render/scenes/practicals.ts EXAMINER_FIGURES.md push-examiner-figures.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI assessments: fresh figure kits for every test, letters only on asked parts, ECZ-style Biology, redrawn heart and microscope" -m "The AI copied the examples in its instructions (15 of 30 circle figures were the example itself). Every test now gets its own figure kits made by the server from random but valid numbers (variety.ts): circle theorems with only deducible finds and measured answers, constructions, Venn problems, globes, cubic graphs, inequalities, Zambian sketch maps, climate graphs and pyramids; the fixed examples are replaced too. letters.ts removes letters no question uses. Biology guidance follows the 2016-2025 papers. Heart (with a flow variant) and microscope redrawn." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not commit. See push-examiner-figures.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
