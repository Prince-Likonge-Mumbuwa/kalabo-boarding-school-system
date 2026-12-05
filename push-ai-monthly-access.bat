@echo off
rem Commits and pushes monthly access for the AI tools: Grant 1 month records the month fee (ZMW 100, editable)
rem with a paid-until date; Finances lists who is covered. See AI_MONTHLY_ACCESS.md. No new packages.
rem After it: run ai-server\restart-ai-server.bat so the AI server loads the change.
rem Output: push-ai-monthly-access.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-ai-monthly-access.log"
set "BRANCH=mnakwebwa-contribution"
echo Push AI tools monthly access  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving monthly access to GitHub...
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
echo ==== tests>>"%LOG%"
call pnpm exec vitest --run ai-server/src/services/FinanceService.spec.ts>>"%LOG%" 2>&1
if errorlevel 1 goto :testfailed
git add -- ai-server/src/types.ts ai-server/src/services/FinanceService.ts ai-server/src/services/FinanceService.spec.ts ai-server/src/routes/superadmin.ts client/types/ai.ts client/services/aiApi.ts client/components/superadmin/AccessTab.tsx client/components/superadmin/FinanceTab.tsx AI_MONTHLY_ACCESS.md push-ai-monthly-access.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI tools: grant a teacher access for one month" -m "Granting access always recorded the term fee for the whole term, so a teacher who paid for one month was booked for a term. The superAdmin can now Grant 1 month: it records the month fee (ZMW 100 until changed in Finances) with the last day it covers. A teacher is counted as paid while a term fee for the current term or a month still running covers them; otherwise they are listed as not paid, with when their month ended. Finances can record a term or a month, shows who is paying monthly and when each runs out, and has a Monthly fee setting. Older entries are term payments, unchanged. Access is not switched off when a month ends." -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p4absHTeDvYJUrvrL5" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%.
echo  NEXT: run ai-server\restart-ai-server.bat so the AI server loads the monthly option.
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:typefailed
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-ai-monthly-access.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-ai-monthly-access.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
