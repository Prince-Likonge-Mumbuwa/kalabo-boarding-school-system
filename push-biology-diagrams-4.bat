@echo off
rem Commits and pushes Biology diagrams round 4: arm muscles and foetus redrawn, new spinal cord cross-section. See BIOLOGY_DIAGRAMS_ROUND4.md.
rem Both sceneCatalog.ts copies updated (keep them identical).
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server.
rem Output: push-biology-diagrams-4.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-biology-diagrams-4.log"
set "BRANCH=mnakwebwa-contribution"
echo Push biology diagrams 4  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving Biology diagrams round 4 to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- client/components/ai/figures/render/scenes/human2.ts client/components/ai/figures/render/scenes/skeleton.ts client/components/ai/figures/render/scenes/biokit.ts client/components/ai/figures/render/scene.ts client/components/ai/figures/sceneCatalog.ts ai-server/src/services/figures/sceneCatalog.ts ai-server/src/services/generation/figures.ts BIOLOGY_DIAGRAMS_ROUND4.md push-biology-diagrams-4.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Biology: arm muscles and foetus redrawn, new spinal cord cross-section" -m "Arm: elbow bent, biceps in front with tendons to the scapula and radius, triceps behind to the point of the ulna, hand. Foetus: head down at the cervix, curled, smooth limbs (new limb() helper in biokit.ts), cord to the placenta. spinal-cord: butterfly grey matter, white matter, central canal, dorsal root with ganglion, ventral root, spinal nerve. figures.ts tells the AI how these are asked." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not commit. See push-biology-diagrams-4.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
