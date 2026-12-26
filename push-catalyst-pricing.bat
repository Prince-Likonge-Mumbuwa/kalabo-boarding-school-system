@echo off
rem push-catalyst-pricing.bat - commits and pushes ONLY the AI server change for Catalyst AI's own fees
rem (December 2026): the stand-alone Catalyst AI app has its own prices, K130 a month and K300 a term,
rem kept apart from the Kalabo school app's fees (which do not change).
rem Nothing else in the folder is committed. Refuses to commit .env or ai-server/storage files.
rem AFTER PUSHING: restart the AI server (ai-server\restart-ai-server.bat) so the new prices are used.
rem Output: push-catalyst-pricing.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-catalyst-pricing.log"
set "BRANCH=mnakwebwa-contribution"
set /a ADDED=0
set /a MISSING=0
echo Push security fixes  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the Catalyst AI pricing change to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :mergefailed
call :add "ai-server/src/types.ts"
call :add "ai-server/src/services/FinanceService.ts"
call :add "ai-server/src/container.ts"
call :add "ai-server/src/app.ts"
call :add "ai-server/src/routes/superadmin.ts"
call :add "ai-server/src/routes/teacher.ts"
call :add "push-catalyst-pricing.bat"
echo  Files found: %ADDED%   Missing (skipped): %MISSING%
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --quiet
if not errorlevel 1 goto :nothingnew
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI server: Catalyst AI has its own fees (K130 a month, K300 a term)" -m "The stand-alone Catalyst AI app (teachers from any Firebase project other than the school app) now has its own term and month fees, kept in finance.json beside the school app fees, which are unchanged. GET /api/pricing?app=catalyst returns them; a Catalyst teacher session shows them; granting access or recording a payment uses the fee of the teacher app; the superAdmin sets them with app standalone." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
goto :push
:nothingnew
echo  Nothing new to commit (already committed). Pushing anything not yet on GitHub...
echo Nothing new to commit.>>"%LOG%"
:push
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. The pricing change is on GitHub, branch %BRANCH%.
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
echo  STOPPED: could not bring in the latest %BRANCH% from GitHub. See push-catalyst-pricing.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-catalyst-pricing.log
goto :end
:pushfailed
echo  STOPPED: committed, but could not push. Check your internet and run this file again. See push-catalyst-pricing.log
goto :end
:end
echo.
pause
endlocal
