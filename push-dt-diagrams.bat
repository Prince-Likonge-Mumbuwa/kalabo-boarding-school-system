@echo off
rem Commits and pushes the Design and Technology diagrams: 18 new drawings (tools, wood joints,
rem screws, the plug, gears, cams, cranks, pulleys, chains, linkages) and the AI's instructions for them.
rem See DESIGN_TECH_DIAGRAMS.md. Also includes the earlier practical-subjects work if it was not pushed yet.
rem No new packages to install. Output: push-dt-diagrams.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-dt-diagrams.log"
set "BRANCH=mnakwebwa-contribution"
echo Push D and T diagrams  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the Design and Technology diagrams to GitHub...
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
git add -- client/components/ai/figures ai-server/src DESIGN_TECH_DIAGRAMS.md push-dt-diagrams.bat PRACTICAL_SUBJECTS_STUDY.md push-practical-subjects.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI figures: Design and Technology diagrams" -m "18 new scenes the app draws for D&T: claw hammer, try square, marking gauge, tenon saw, chisel, hacksaw, file, bench vice, odd-leg calipers, wood screws (3 kinds), three-pin plug, wood joints in exploded isometric (8 kinds), gears (4 kinds), cam and follower (4 cams), crank and slider, belt and pulley (open, crossed), chain and sprocket, linkages (3 kinds). Drawers in render/scenes/dttools.ts, dtjoints.ts, dtmech.ts; both scene catalogues updated." -m "figures.ts: a Design and Technology figure family that gets only these scenes plus circuit, logic and lever/pulley figures, with how ECZ asks about them. The D&T guide and ECZ style now build Section A and Part II questions on figures." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p7NWBtQag5gWsG5Njc" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-dt-diagrams.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-dt-diagrams.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
