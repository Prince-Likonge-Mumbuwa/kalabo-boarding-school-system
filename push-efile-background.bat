@echo off
rem push-efile-background.bat - commits and pushes ONLY the AI server change that writes the Lesson Grid and the
rem Individual Work Plan in the background (December 2026). They take the AI a few minutes, longer than the
rem Cloudflare tunnel waits for an answer (100 seconds), so teachers saw an error. Now the app gets a job number
rem at once and asks until the document is saved. Nothing else in the folder is committed.
rem AFTER PUSHING: restart the AI server (ai-server\restart-ai-server.bat).
rem Output: push-efile-background.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-efile-background.log"
set "BRANCH=mnakwebwa-contribution"
set /a ADDED=0
set /a MISSING=0
echo Push security fixes  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the background-writing change to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :mergefailed
call :add "ai-server/src/routes/teacher.ts"
call :add "push-efile-background.bat"
echo  Files found: %ADDED%   Missing (skipped): %MISSING%
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --quiet
if not errorlevel 1 goto :nothingnew
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI server: write the Lesson Grid and the Work Plan in the background" -m "POST /efile-file/syllabus-grid and /efile-file/work-plan with ?background=1 answer 202 with a job id at once and keep writing; GET /efile-file/jobs/:id tells the app when the entry is saved (or why it failed). Long grids took longer than the Cloudflare tunnel waits (100 s), so the app showed an error. Without ?background=1 they work as before (the school app)." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  NEXT: restart the AI server (ai-server\restart-ai-server.bat)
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
echo  STOPPED: could not bring in the latest %BRANCH% from GitHub. See push-efile-background.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-efile-background.log
goto :end
:pushfailed
echo  STOPPED: committed, but could not push. Check your internet and run this file again. See push-efile-background.log
goto :end
:end
echo.
pause
endlocal
