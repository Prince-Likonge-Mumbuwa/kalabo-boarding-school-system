@echo off
rem Commits and pushes Biology diagrams round 2. See BIOLOGY_DIAGRAMS_ROUND2.md.
rem Redrawn: flower, endocrine glands, alimentary canal, neurone. New: Rhizopus, jaws and teeth (herbivore/carnivore).
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server (the AI is told about the new figures).
rem Output: push-biology-diagrams-2.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-biology-diagrams-2.log"
set "BRANCH=mnakwebwa-contribution"
echo Push biology diagrams round 2  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving Biology diagrams round 2 to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- client/components/ai/figures/render/scenes/plants.ts client/components/ai/figures/render/scenes/human1.ts client/components/ai/figures/render/scenes/human2.ts client/components/ai/figures/render/scenes/fungi.ts client/components/ai/figures/render/scene.ts client/components/ai/figures/sceneCatalog.ts ai-server/src/services/figures/sceneCatalog.ts ai-server/src/services/generation/figures.ts BIOLOGY_DIAGRAMS_ROUND2.md push-biology-diagrams-2.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Biology diagrams: redrawn flower, endocrine glands, alimentary canal and neurone; new Rhizopus and mammal jaws and teeth" -m "Judged all 42 Biology drawings against ECZ's and redrew the weakest of the most used. Added the two figures ECZ Paper 1 uses often that the app could not draw (rhizopus with a burst variant; mammal-teeth herbivore/carnivore), in both scene catalogues and offered to Biology papers." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not commit. See push-biology-diagrams-2.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
