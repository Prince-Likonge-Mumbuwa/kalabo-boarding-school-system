@echo off
rem Commits and pushes fresh Mathematics diagram kits. See MATHEMATICS_KITS.md.
rem Every maths paper now gets new trigonometry, bearings, solids, transformations, speed-time and statistics figures.
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server.
rem Output: push-maths-kits.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-maths-kits.log"
set "BRANCH=mnakwebwa-contribution"
echo Push maths kits  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the Mathematics diagram kits to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- ai-server/src/services/generation/variety.ts ai-server/src/services/generation/figures.ts ai-server/src/services/generation/variety.spec.ts MATHEMATICS_KITS.md push-maths-kits.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Mathematics: fresh trigonometry, bearings, solid, transformation, speed-time and statistics kits for every paper" -m "From the 27 Mathematics past papers. variety.ts gets trigKit (three places, cosine and sine rule, area, shortest distance), bearingKit (journey on two bearings), solidKit (cone, cylinder, frustum, pyramid, hemisphere, prism, sphere), transformKit (shape and image apart on the grid, answer from describeTransformation), speedTimeKit and statsKit (grouped table with mean, standard deviation, cumulative frequency, median and quartiles). The fixed geometry, solid and plane examples are no longer shown to the AI. Each kit checked 200 times against the figure checker: 0 problems, 0 answer mismatches." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not commit. See push-maths-kits.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
