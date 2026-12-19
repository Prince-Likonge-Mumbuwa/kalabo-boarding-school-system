@echo off
rem Commits and pushes generated topographical map extracts for Geography. See GEOGRAPHY_MAP_EXTRACTS.md.
rem New figure type "topo": a 1:50 000 map extract made from a seed, with every map-work answer worked out.
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server.
rem Output: push-map-extracts.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-map-extracts.log"
set "BRANCH=mnakwebwa-contribution"
echo Push map extracts  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the Geography map extracts to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- client/components/ai/figures/topoMath.ts client/components/ai/figures/render/topo.ts client/components/ai/figures/render/topo.spec.ts client/components/ai/figures/render/index.ts client/components/ai/figures/spec.ts ai-server/src/services/figures/topoMath.ts ai-server/src/services/figures/topo.spec.ts ai-server/src/services/figures/spec.ts ai-server/src/services/figures/check.ts ai-server/src/services/figures/process.ts ai-server/src/services/generation/variety.ts ai-server/src/services/generation/figures.ts ai-server/src/services/generation/geographyGuide.ts GEOGRAPHY_MAP_EXTRACTS.md push-map-extracts.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Geography: generated 1:50 000 topographical map extracts for map work, with every answer worked out" -m "Every Geography Paper 1 opens with about twelve map-work questions on a survey map extract. New figure type topo (topoMath.ts, identical in client and server): terrain with carved valleys and 20 m contours, rivers routed downhill, a town with services, huts, road with bridge, railway, track, dam, trig stations, spot heights and a kilometre grid, all from one seed. topoFacts gives grid references, heights, directions, bearings, distances, gradient, river flow, drainage, settlement and relief for the key. Every Geography paper gets a map kit." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not commit. See push-map-extracts.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
