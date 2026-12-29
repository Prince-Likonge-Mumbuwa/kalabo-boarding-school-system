@echo off
rem push-new-look.bat - commits and pushes ONLY the new look of 29 December 2026:
rem Catalyst AI's dashboard design in Kalabo Boarding's own colours (black, blue, white).
rem   - sidebar: near-black, the school crest, a ringed avatar, menu items that slide in,
rem     a blue bar and a light sweep on the chosen one
rem   - top bar: black into blue, page name and date, a blue line drawing along its bottom
rem   - every page fades up as it opens; workspace tabs animate
rem   - teacher and admin dashboards: a dark banner with a blue glow
rem   - landing page: dark photo hero, floating card, blocks that appear as you scroll
rem   - sign in / sign up: black-to-blue veil with drifting glows
rem   - dashboards laid out as Catalyst AI's Home: the big question, four line-icon shortcuts,
rem     the point under the banner, the round blue "+" button, ring charts and tool cards
rem   - Tabler icons, the same as Catalyst AI (package.json and pnpm-lock.yaml: @tabler/icons-react)
rem   - all motion switches off for people who ask their phone for less motion
rem Nothing else in the folder is committed. Netlify rebuilds the site by itself.
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-new-look.log"
set "BRANCH=mnakwebwa-contribution"
set /a ADDED=0
set /a MISSING=0
echo Push new look  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the new look to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :mergefailed
call :add "client/global.css"
call :add "client/components/DashboardLayout.tsx"
call :add "client/components/Header.tsx"
call :add "client/components/Layout.tsx"
call :add "client/components/Reveal.tsx"
call :add "client/components/nerve/NervePanels.tsx"
call :add "client/components/ui/button.tsx"
call :add "client/components/ui/card.tsx"
call :add "client/components/workspace/TabbedWorkspace.tsx"
call :add "client/pages/AdminDashboard.tsx"
call :add "client/pages/Landing.tsx"
call :add "client/pages/SignIn.tsx"
call :add "client/pages/SignUp.tsx"
call :add "client/pages/TeacherDashboard.tsx"
call :add "client/pages/AdminDashboard.spec.tsx"
call :add "client/components/home/HeroBand.tsx"
call :add "client/components/home/RingStat.tsx"
call :add "client/components/home/ActionCard.tsx"
call :add "package.json"
call :add "pnpm-lock.yaml"
call :add "push-new-look.bat"
echo  Files found: %ADDED%   Missing (skipped): %MISSING%
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --quiet
if not errorlevel 1 goto :nothingnew
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "New look: Catalyst AI dashboard design and Home layout in Kalabo colours" -m "Near-black sidebar with crest and animated menu, black-to-blue top bar with drawing line, page fade-in, animated workspace tabs, dark glowing banners on the teacher and admin dashboards, dark animated landing page with scroll reveal, black-to-blue sign in and sign up. Motion off with prefers-reduced-motion." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not bring in the latest %BRANCH% from GitHub. See push-new-look.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-new-look.log
goto :end
:pushfailed
echo  STOPPED: committed, but could not push. Check your internet and run this file again. See push-new-look.log
goto :end
:end
echo.
pause
endlocal
