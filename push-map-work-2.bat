@echo off
rem Commits and pushes Geography map work round 2: land use, area, vegetation and cross-sections on the map extract. See GEOGRAPHY_MAP_WORK_2.md.
rem Both topoMath.ts copies are changed together (keep them identical).
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server.
rem Output: push-map-work-2.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-map-work-2.log"
set "BRANCH=mnakwebwa-contribution"
echo Push map work 2  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving Geography map work round 2 to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- client/components/ai/figures/topoMath.ts client/components/ai/figures/spec.ts client/components/ai/figures/render/topo.ts client/components/ai/figures/render/topo.spec.ts ai-server/src/services/figures/topoMath.ts ai-server/src/services/figures/check.ts ai-server/src/services/figures/spec.ts ai-server/src/services/figures/topo.spec.ts ai-server/src/services/generation/variety.ts ai-server/src/services/generation/figures.ts GEOGRAPHY_MAP_WORK_2.md push-map-work-2.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Geography map work: woodland, swamp and estate on the map extract, areas by counting squares, vegetation by grid square, and cross-sections with intervisibility" -m "topoMath.ts (both copies) adds land use with its own random numbers (old maps keep their rivers, roads and features), landArea (exact and full + half part squares, with the range to accept), sectionOf / sectionProfile / intervisible for the line A-B. render/topo.ts draws the land-use symbols, dotted boundaries, key entries, the line A-B (section: true) and the cross-section itself (view: section). The checker adds cross-section answers only when the line is on the map." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not commit. See push-map-work-2.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
