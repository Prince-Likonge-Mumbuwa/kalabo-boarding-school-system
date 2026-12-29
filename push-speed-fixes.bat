@echo off
rem push-speed-fixes.bat - commits and pushes ONLY the speed fixes of 29 December 2026:
rem   - whole Teacher's File PDF: documents fetched several at a time, not one by one
rem   - Boarding (sick bay, exeats, bed checks, referrals), Admissions intake, class recount,
rem     repeat notices and transfer-in SBA: Firestore reads at the same time, not one by one
rem   - eFile deletes happen on screen at once (put back with the reason if the server refuses)
rem   - Sign Up and Parent Portal use small background pictures (100 KB / 240 KB, not 1.8 MB / 800 KB)
rem   - lazy-loaded thumbnails; browsers keep /assets/* (new names every release)
rem   - 8 Firestore indexes added to firestore.indexes.json
rem Nothing else in the folder is committed. Netlify rebuilds the site by itself.
rem AFTER PUSHING: run deploy-firestore-indexes.bat once (the indexes are a Firebase setting).
rem Output: push-speed-fixes.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-speed-fixes.log"
set "BRANCH=mnakwebwa-contribution"
set /a ADDED=0
set /a MISSING=0
echo Push speed fixes  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the speed fixes to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :mergefailed
call :add "client/services/pdf/efileExport.ts"
call :add "client/services/boardingCareService.ts"
call :add "client/services/admissionsService.ts"
call :add "client/services/repeatNoticeService.ts"
call :add "client/services/sbaService.ts"
call :add "client/pages/teacher/ai/EFile.tsx"
call :add "client/pages/teacher/ai/EFileDocument.tsx"
call :add "client/components/ai/ScanCapture.tsx"
call :add "client/components/ai/figures/FigureLibraryDialog.tsx"
call :add "client/pages/SignUp.tsx"
call :add "client/pages/ParentPortal.tsx"
call :add "public/images/signup-bg-1920.jpg"
call :add "public/images/signup-bg-960.jpg"
call :add "firestore.indexes.json"
call :add "netlify.toml"
call :add "deploy-firestore-indexes.bat"
call :add "push-speed-fixes.bat"
echo  Files found: %ADDED%   Missing (skipped): %MISSING%
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --quiet
if not errorlevel 1 goto :nothingnew
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Speed: parallel reads, instant eFile deletes, small backgrounds, asset caching, indexes" -m "Whole-file PDF loads 6 documents at a time. Boarding lists, admissions intake, class recount, repeat notices and transfer-in SBA read Firestore in parallel. eFile entry, scan and document deletes update the screen first and roll back on error. Sign Up and Parent Portal backgrounds use 1920px copies. Lazy thumbnails. /assets/* cached for a year. 8 composite indexes for teachers, sponsors and exam configs." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  NEXT: run deploy-firestore-indexes.bat once.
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
echo  STOPPED: could not bring in the latest %BRANCH% from GitHub. See push-speed-fixes.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-speed-fixes.log
goto :end
:pushfailed
echo  STOPPED: committed, but could not push. Check your internet and run this file again. See push-speed-fixes.log
goto :end
:end
echo.
pause
endlocal
