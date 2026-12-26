@echo off
rem push-efile-edit.bat - commits and pushes ONLY the AI server change that lets a teacher edit a saved
rem eFile document (its title and text): PUT /teacher/efile/:id (December 2026). Catalyst AI's eFile uses it.
rem It also carries the background Lesson Grid change if push-efile-background.bat was not run yet.
rem Nothing else in the folder is committed.
rem AFTER PUSHING: restart the AI server (ai-server\restart-ai-server.bat).
rem Output: push-efile-edit.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-efile-edit.log"
set "BRANCH=mnakwebwa-contribution"
set /a ADDED=0
set /a MISSING=0
echo Push eFile editing  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the document-editing change to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :mergefailed
call :add "ai-server/src/routes/teacher.ts"
call :add "ai-server/src/services/EFileService.ts"
call :add "push-efile-edit.bat"
echo  Files found: %ADDED%   Missing (skipped): %MISSING%
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --quiet
if not errorlevel 1 goto :nothingnew
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI server: teachers can edit a saved eFile document" -m "PUT /teacher/efile/:id with { title?, content? } (EFileService.updateDocument). Catalyst AI's eFile uses it to edit lesson plans, schemes and other AI documents. The school app is unchanged." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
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
echo  STOPPED: could not bring in the latest %BRANCH% from GitHub. See push-efile-edit.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-efile-edit.log
goto :end
:pushfailed
echo  STOPPED: committed, but could not push. Check your internet and run this file again. See push-efile-edit.log
goto :end
:end
echo.
pause
endlocal
