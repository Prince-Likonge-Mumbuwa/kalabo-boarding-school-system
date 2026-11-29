@echo off
rem Commits ALL uncommitted changes in this project (new, changed and deleted files) on branch mnakwebwa-contribution.
rem Safety: any .env file (.env, .env.local, .env.production...) and ai-server/storage are always left out.
rem After committing it asks whether to push to GitHub. Output: commit-all-changes.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0commit-all-changes.log"
set "BRANCH=mnakwebwa-contribution"
echo Commit all changes  %DATE% %TIME%> "%LOG%"
echo.
echo  Committing all uncommitted changes...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch

echo ==== status before>>"%LOG%"
git status --short>>"%LOG%" 2>&1

rem Stage everything, then take secrets and AI storage back out
git add -A>>"%LOG%" 2>&1
git reset -q -- ".env" ".env.*" "ai-server/.env" "ai-server/.env.*" "ai-server/storage">>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env ai-server/storage/" >nul
if not errorlevel 1 goto :secrets

git diff --cached --quiet
if not errorlevel 1 goto :nothing

echo ==== files being committed>>"%LOG%"
git diff --cached --stat>>"%LOG%" 2>&1
for /f %%n in ('git diff --cached --name-only ^| find /c /v ""') do set "COUNT=%%n"
echo  %COUNT% files will be committed (full list in commit-all-changes.log).

git commit -m "Save all uncommitted work (%DATE%)" -m "Study guides, AI tools, push scripts and other work in progress, committed together." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p5afNPWVyhea6W353p" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
echo  Committed on this computer.
echo.
choice /c YN /m " Push to GitHub now"
if errorlevel 2 goto :nopush
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%.
goto :end
:nopush
echo  Not pushed. The commit is saved on this computer; run this again or git push later.
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:nothing
echo  Nothing to commit - everything is already saved.
goto :end
:failed
echo  STOPPED: could not commit. See commit-all-changes.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer. See commit-all-changes.log
goto :end
:end
echo.
timeout /t 10 >nul
endlocal
