@echo off
rem push-inner-pages.bat - commits and pushes the Kalabo inner-pages restyle of 29 December 2026.
rem It carries TWO pieces of work together, because they now live in the same files:
rem   1. The restyle another Claude session made on this PC on 29 Dec (13:00-14:00): slate colours,
rem      Catalyst-style page titles and buttons, the admin "kit", the redesigned superadmin area,
rem      the coat-of-arms letterhead; client\components\repeat\RepeatNoticesPanel.tsx removed.
rem   2. This chat's part on top: every page's icons are Tabler (client\components\icons.tsx),
rem      shared page styles in client\global.css (soft panels, rounded inputs, table headings),
rem      Attendance tabs on one line on phones. Where both changed the same line, (1) was kept.
rem It commits everything changed under client\ (and this script). Netlify rebuilds by itself.
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-inner-pages.log"
set "BRANCH=mnakwebwa-contribution"
set /a ADDED=0
set /a MISSING=0
echo Push inner pages  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the inner-pages restyle to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :mergefailed
rem Everything under client\ (new, changed and removed files), then this script.
git add -A -- client >>"%LOG%" 2>&1
call :add "push-inner-pages.bat"
echo  Files found: %ADDED%   Missing (skipped): %MISSING%
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --quiet
if not errorlevel 1 goto :nothingnew
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Inner pages in the Catalyst look: slate restyle, admin kit, superadmin redesign, letterhead; Tabler icons everywhere" -m "Restyle made on the PC on 29 Dec (slate colours, page titles, buttons, admin kit, superadmin console, coat-of-arms letterhead; RepeatNoticesPanel removed) plus Tabler icons in every page through client/components/icons.tsx, shared inner-page styles in global.css and one-line Attendance tabs on phones." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
goto :push
:nothingnew
echo  Nothing new to commit (already committed). Pushing anything not yet on GitHub...
echo Nothing new to commit.>>"%LOG%"
:push
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. The change is on GitHub, branch %BRANCH%.
echo  Netlify rebuilds the site in a few minutes.
echo  Open the site after the rebuild and press Ctrl+F5 once to see the new look.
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
echo  STOPPED: could not bring in the latest %BRANCH% from GitHub. See push-inner-pages.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-inner-pages.log
goto :end
:pushfailed
echo  STOPPED: committed, but could not push. Check your internet and run this file again. See push-inner-pages.log
goto :end
:end
echo.
pause
endlocal
