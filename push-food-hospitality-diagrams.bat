@echo off
rem Commits and pushes the Food and Nutrition and Hospitality diagrams: 13 new drawings (table covers,
rem heat transfer, wheat grain, egg, kitchens, fridge, pressure cooker, food pyramid, glassware, face shapes,
rem hair, nail, care symbols). See FOOD_HOSPITALITY_DIAGRAMS.md. Also includes the D and T diagrams if not pushed yet.
rem No new packages to install. Output: push-food-hospitality-diagrams.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-food-hospitality-diagrams.log"
set "BRANCH=mnakwebwa-contribution"
echo Push food and hospitality diagrams  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the Food and Nutrition and Hospitality diagrams to GitHub...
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
git add -- client/components/ai/figures ai-server/src FOOD_HOSPITALITY_DIAGRAMS.md push-food-hospitality-diagrams.bat DESIGN_TECH_DIAGRAMS.md push-dt-diagrams.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI figures: Food and Nutrition and Hospitality diagrams" -m "13 new scenes: table cover (lunch, breakfast, a la carte), heat transfer in cooking, wheat grain, hen egg, kitchen layouts with the work triangle (5 kinds), refrigerator storage, pressure cooker, food pyramid (levels from items), glassware, face shapes (6), hair shaft, nail (top and section), laundry care symbols. Drawers in render/scenes/homeec.ts and hospitality.ts." -m "figures.ts: food and hospitality figure families, each with its own scene list and how to ask with them. check.ts: a lettered food pyramid level is answered with its food group, not as a food-chain trophic level." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p7NWBtQag5gWsG5Njc" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-food-hospitality-diagrams.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-food-hospitality-diagrams.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
