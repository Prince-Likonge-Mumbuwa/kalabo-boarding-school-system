@echo off
rem Commits and pushes Biology diagrams round 3: vertebrae, vertebral column, synovial joint, fish gill, root hair. See BIOLOGY_DIAGRAMS_ROUND3.md.
rem New file render/scenes/skeleton.ts; both sceneCatalog.ts copies updated (keep them identical).
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server.
rem Output: push-biology-diagrams-3.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-biology-diagrams-3.log"
set "BRANCH=mnakwebwa-contribution"
echo Push biology diagrams 3  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving Biology diagrams round 3 to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- client/components/ai/figures/render/scenes/skeleton.ts client/components/ai/figures/render/scenes/human2.ts client/components/ai/figures/render/scenes/cells.ts client/components/ai/figures/render/scene.ts client/components/ai/figures/sceneCatalog.ts ai-server/src/services/figures/sceneCatalog.ts ai-server/src/services/generation/figures.ts BIOLOGY_DIAGRAMS_ROUND3.md push-biology-diagrams-3.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Biology: redrawn vertebrae (cervical, thoracic, lumbar), new vertebral column section and fish gill, better synovial joint and root hair" -m "From the Biology papers: vertebrae appear in 13 papers (identify X, Y, Z; which region and why), gills in 5 (functions of filaments and rakers). New render/scenes/skeleton.ts holds vertebra (four variants, each with the feature examiners ask about), synovialJoint (bone ends capped with cartilage, fluid, membrane, capsule, ligaments bone to bone) and fishGill. Root hair cell now has a vacuole running into the hair. figures.ts tells the AI how ECZ asks these." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not commit. See push-biology-diagrams-3.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
