@echo off
rem Commits and pushes today's work (30 Nov 2026):
rem  1. Scheme of work: English laid out like the Languages Department's scheme (one row per lesson,
rem     their columns, test weeks box, HOD's comment), syllabus activities and printed page numbers,
rem     English topics shared out by term. See AI_TEACHING_MODULES.md section 7.
rem  2. AI Tools on phones: tables as cards, 44px touch targets, bottom-sheet dialogs. See RESPONSIVE_UI_STUDY.md.
rem  3. The writing follower: the page scrolls with the text again on laptops.
rem Not included: ai-server/storage (the curriculum-maps.json name fixes are data: upload them with
rem deploy\upload-ai-storage.bat). No new packages to install. Output: push-scheme-and-mobile.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-scheme-and-mobile.log"
set "BRANCH=mnakwebwa-contribution"
echo Push scheme and mobile  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the scheme of work and phone layout changes to GitHub...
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
git add -- ai-server/src client/components/ai client/pages/teacher/ai client/components/DashboardLayout.tsx tailwind.config.ts AI_TEACHING_MODULES.md RESPONSIVE_UI_STUDY.md push-scheme-and-mobile.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --quiet
if not errorlevel 1 goto :nothing
echo ==== files being committed>>"%LOG%"
git diff --cached --stat>>"%LOG%" 2>&1
for /f %%n in ('git diff --cached --name-only ^| find /c /v ""') do set "COUNT=%%n"
echo  %COUNT% files will be committed (list in push-scheme-and-mobile.log).
git commit -m "AI tools: English scheme of work like the department's, phone layout, writing follower" -m "Scheme of work: English is one row per lesson in the Languages Department's columns, with a two-week cycle of components, materials and strategies per component, a Test weeks box and an HOD's comment line. The syllabus block now carries the learning activities and printed page numbers (pageOffset), and English topics are shared out by term when none are ticked. The work plan and lesson grid read a scheme through schemeOutline.ts. 10 new tests." -m "Phones: wide tables show as labelled cards on a narrow sheet (container queries) with a Cards / Table as printed switch, 44px touch targets on touch screens (touch: variant), pinned toolbars let go on short screens (short: variant), dialogs become bottom sheets, toolbar buttons wrap. RESPONSIVE_UI_STUDY.md explains each technique." -m "Writing follower: chooses the scroll box by its style, so the page scrolls with the text on laptops again, and keeps room under the writing while it streams." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p4DEEvuS66sWKxhC2Z" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-scheme-and-mobile.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:nothing
echo  Nothing to commit - these changes are already saved.
goto :end
:failed
echo  STOPPED: could not commit. See push-scheme-and-mobile.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer. See push-scheme-and-mobile.log
goto :end
:end
echo.
timeout /t 10 >nul
endlocal
