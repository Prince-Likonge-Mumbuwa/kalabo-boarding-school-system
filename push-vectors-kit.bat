@echo off
rem Commits and pushes the Mathematics vectors kit and vector checker. See VECTORS_KIT.md.
rem Every maths paper gets a fresh vector diagram; the server checks ratios and works out each vector in terms of a and b.
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server.
rem Output: push-vectors-kit.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-vectors-kit.log"
set "BRANCH=mnakwebwa-contribution"
echo Push vectors kit  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the Mathematics vectors kit to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- client/components/ai/figures/spec.ts client/components/ai/figures/render/geometry.ts ai-server/src/services/figures/spec.ts ai-server/src/services/figures/checkMaths.ts ai-server/src/services/generation/variety.ts ai-server/src/services/generation/figures.ts ai-server/src/services/generation/variety.spec.ts VECTORS_KIT.md push-vectors-kit.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Mathematics: fresh vector diagrams for every paper, with exact answers checked from the drawing" -m "From the Paper 2 vector questions (triangle with a ratio point and a side produced, parallelogram with diagonals, two lines meeting with h and k). Geometry sides can now carry a middle arrowhead with a bold label. checkMaths.ts reads a and b from the arrows, works out any vector XY as exact fractions in ECZ form, e.g. (3/7)(b - 2a), checks other arrow labels and every ratio the question states. vectorKit in variety.ts: 400 kits, 0 problems, 0 answer mismatches." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not commit. See push-vectors-kit.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
