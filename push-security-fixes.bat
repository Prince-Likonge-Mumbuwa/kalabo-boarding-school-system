@echo off
rem push-security-fixes.bat - commits and pushes ONLY the high-risk security fix (December 2026):
rem   the AI server's superAdmin sign-in is protected against password guessing
rem   (10 tries a minute from one address, then longer and longer lock-outs),
rem plus the backup scripts (they do nothing until install-ai-backup.bat is run).
rem Nothing else in the folder is committed. Refuses to commit .env or ai-server/storage files.
rem AFTER PUSHING: restart the AI server (ai-server\restart-ai-server.bat) so the protection is on.
rem Output: push-security-fixes.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-security-fixes.log"
set "BRANCH=mnakwebwa-contribution"
set /a ADDED=0
set /a MISSING=0
echo Push security fixes  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the security fix to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :mergefailed
call :add "ai-server/src/routes/superadmin.ts"
call :add "ai-server/src/services/SuperAdminService.ts"
call :add "ai-server/src/utils/rateLimit.ts"
call :add "ai-server/.gitignore"
call :add "ai-server/.env.example"
call :add "ai-server/scripts/backup-storage.ps1"
call :add "ai-server/scripts/restore-backup.ps1"
call :add "ai-server/install-ai-backup.bat"
call :add "ai-server/backup-ai-now.bat"
call :add "ai-server/restore-ai-backup.bat"
call :add "ai-server/uninstall-ai-backup.bat"
call :add "push-security-fixes.bat"
echo  Files found: %ADDED%   Missing (skipped): %MISSING%
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --quiet
if not errorlevel 1 goto :nothingnew
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI server: protect the superAdmin sign-in against password guessing; storage backup scripts" -m "Security review, December 2026 (high-risk fix only): at most 10 superAdmin sign-in attempts a minute from one network address, and after 5 wrong passwords that address is locked out for 1 minute, then 2, 4, 8 ... up to 60 minutes; the address is the visitor's real one behind the Cloudflare tunnel. Also adds encrypted daily and weekly backups of ai-server/storage (install-ai-backup.bat), off until installed." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
goto :push
:nothingnew
echo  Nothing new to commit (already committed). Pushing anything not yet on GitHub...
echo Nothing new to commit.>>"%LOG%"
:push
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. The security fix is on GitHub, branch %BRANCH%.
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
echo  STOPPED: could not bring in the latest %BRANCH% from GitHub. See push-security-fixes.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-security-fixes.log
goto :end
:pushfailed
echo  STOPPED: committed, but could not push. Check your internet and run this file again. See push-security-fixes.log
goto :end
:end
echo.
pause
endlocal
