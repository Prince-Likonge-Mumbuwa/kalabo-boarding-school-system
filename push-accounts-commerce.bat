@echo off
rem Commits and pushes the Principles of Accounts and Commerce alignment for the AI tools:
rem subject guides, ECZ styles, the Accounts marking-key layout, the arithmetic check for
rem accounts and trial balances, and the syllabus-reader fixes. See ACCOUNTS_COMMERCE_STUDY.md.
rem No new packages to install. Output: push-accounts-commerce.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-accounts-commerce.log"
set "BRANCH=mnakwebwa-contribution"
echo Push Accounts and Commerce  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the Accounts and Commerce work to GitHub...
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
git add -- ai-server/src ACCOUNTS_COMMERCE_STUDY.md push-accounts-commerce.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI tools: align Principles of Accounts and Commerce with the CDC syllabus and ECZ papers" -m "Accounts and Commerce fell through to the Computer Studies question style. They now have their own ECZ styles (from 21 Accounts and 12 Commerce papers), sub-topic guides for lesson plans, schemes of work, homework, remedial work, notes and tests (accountsGuide.ts, commerceGuide.ts, guideKit.ts), an Accounts marking-key layout with every format written out as a table, and a server-side arithmetic check that re-adds ledger accounts, cash books, journals and trial balances (accountsCheck.ts, with tests)." -m "Syllabus reader: fixes CUSTOMS AND EXCISE, (ZRA), 2CONSUMER and split hyphens in the shared Commerce and Accounts book; the textRepair fix also corrects text in the Biology, Physics and Fashion syllabi. POA and Accounts now count as Principles of Accounts." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p7NWBtQag5gWsG5Njc" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-accounts-commerce.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-accounts-commerce.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
