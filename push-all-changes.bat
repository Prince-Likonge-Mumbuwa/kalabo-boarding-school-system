@echo off
rem push-all-changes.bat - commits and pushes ALL the assessment-tool changes from every round in one go:
rem   1 diagram variety + topic lock   2 examiner figures (circle kits, letters)   3 Biology round 2
rem   4 Geography map extracts         5 Mathematics kits                         6 vectors kit
rem   7 Biology round 3
rem Safe to run even if you already ran some of the single push files: it only commits what is still new.
rem Refuses to commit .env or ai-server/storage files. No new packages. No Firestore rules change.
rem AFTER PUSHING: restart the AI server (ai-server\restart-ai-server.bat).
rem Output: push-all-changes.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-all-changes.log"
set "BRANCH=mnakwebwa-contribution"
set /a ADDED=0
set /a MISSING=0
echo Push all changes  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving all the assessment-tool changes to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :mergefailed

call :add "BIOLOGY_DIAGRAMS_ROUND2.md"
call :add "BIOLOGY_DIAGRAMS_ROUND3.md"
call :add "DIAGRAM_VARIETY_AND_TOPIC_LOCK.md"
call :add "EXAMINER_FIGURES.md"
call :add "GEOGRAPHY_MAP_EXTRACTS.md"
call :add "MATHEMATICS_KITS.md"
call :add "VECTORS_KIT.md"
call :add "ai-server/src/config/env.ts"
call :add "ai-server/src/routes/teacher.ts"
call :add "ai-server/src/services/figures/check.ts"
call :add "ai-server/src/services/figures/checkMaths.ts"
call :add "ai-server/src/services/figures/letters.spec.ts"
call :add "ai-server/src/services/figures/letters.ts"
call :add "ai-server/src/services/figures/process.ts"
call :add "ai-server/src/services/figures/sceneCatalog.ts"
call :add "ai-server/src/services/figures/sceneViews.spec.ts"
call :add "ai-server/src/services/figures/spec.ts"
call :add "ai-server/src/services/figures/topo.spec.ts"
call :add "ai-server/src/services/figures/topoMath.ts"
call :add "ai-server/src/services/generation/figures.ts"
call :add "ai-server/src/services/generation/geographyGuide.ts"
call :add "ai-server/src/services/generation/prompts.ts"
call :add "ai-server/src/services/generation/topicCheck.spec.ts"
call :add "ai-server/src/services/generation/topicCheck.ts"
call :add "ai-server/src/services/generation/variety.spec.ts"
call :add "ai-server/src/services/generation/variety.ts"
call :add "client/components/ai/figures/render/geometry.ts"
call :add "client/components/ai/figures/render/index.ts"
call :add "client/components/ai/figures/render/scene.ts"
call :add "client/components/ai/figures/render/sceneVariety.spec.ts"
call :add "client/components/ai/figures/render/scenes/cells.ts"
call :add "client/components/ai/figures/render/scenes/fungi.ts"
call :add "client/components/ai/figures/render/scenes/human1.ts"
call :add "client/components/ai/figures/render/scenes/human2.ts"
call :add "client/components/ai/figures/render/scenes/kit.ts"
call :add "client/components/ai/figures/render/scenes/plants.ts"
call :add "client/components/ai/figures/render/scenes/practicals.ts"
call :add "client/components/ai/figures/render/scenes/skeleton.ts"
call :add "client/components/ai/figures/render/scenes/water.ts"
call :add "client/components/ai/figures/render/topo.spec.ts"
call :add "client/components/ai/figures/render/topo.ts"
call :add "client/components/ai/figures/sceneCatalog.ts"
call :add "client/components/ai/figures/spec.ts"
call :add "client/components/ai/figures/topoMath.ts"
call :add "push-biology-diagrams-2.bat"
call :add "push-biology-diagrams-3.bat"
call :add "push-diagram-variety-topic-lock.bat"
call :add "push-examiner-figures.bat"
call :add "push-map-extracts.bat"
call :add "push-maths-kits.bat"
call :add "push-vectors-kit.bat"
call :add "PUSH_ALL_CHANGES.md"
call :add "push-all-changes.bat"

echo  Files found: %ADDED%   Missing (skipped): %MISSING%
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --quiet
if not errorlevel 1 goto :nothingnew
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Examiner-level assessment tool: varied diagrams, topic lock, checked figures for Biology, Geography and Mathematics" -m "All rounds together: fresh server-made figure kits per paper (circle theorems, constructions, Venn, globe, graphs, inequalities, trigonometry, bearings, solids, transformations, speed-time, statistics, vectors), topic lock for off-topic questions, unused-letter pruning, generated 1:50 000 map extracts with worked answers, and redrawn Biology diagrams (heart, microscope, flower, digestive system, endocrine glands, neurone, Rhizopus, teeth, vertebrae, vertebral column, synovial joint, fish gill, root hair). See the .md write-ups in the project folder." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
goto :push
:nothingnew
echo  Nothing new to commit (already committed). Pushing anything not yet on GitHub...
echo Nothing new to commit.>>"%LOG%"
:push
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Everything is on GitHub, branch %BRANCH%.
echo  NEXT: restart the AI server (ai-server\restart-ai-server.bat).
goto :end

:add
set "P=%~1"
set "W=%P:/=\%"
if exist "%W%" (
  git add -- "%P%" >>"%LOG%" 2>&1
  set /a ADDED+=1
) else (
  echo MISSING: %P%>>"%LOG%"
  set /a MISSING+=1
)
goto :eof

:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
echo  Switch with:  git checkout %BRANCH%
goto :end
:mergefailed
echo  STOPPED: could not bring in the latest %BRANCH% from GitHub. See push-all-changes.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-all-changes.log
goto :end
:pushfailed
echo  STOPPED: committed, but could not push. Check your internet and run this file again. See push-all-changes.log
goto :end
:end
echo.
pause
endlocal
