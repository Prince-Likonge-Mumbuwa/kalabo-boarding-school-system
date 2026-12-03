@echo off
rem Commits and pushes: sample learner scripts in SBA entry (kept in the eFile, 11 (v)), and ONE
rem exam configuration per term (saving edits it instead of adding another). See
rem SBA_SCRIPTS_AND_EXAM_CONFIG.md. No new packages to install. No Firestore rules to deploy.
rem Output: push-sba-scripts-exam-config.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-sba-scripts-exam-config.log"
set "BRANCH=mnakwebwa-contribution"
echo Push SBA scripts and exam config  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the SBA scripts and exam configuration changes to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
echo ==== tests>>"%LOG%"
call pnpm exec vitest --run client/services/examConfigService.spec.ts client/pages/admin/ExamManagement.spec.tsx client/services/sbaScripts.spec.ts client/components/sba/SbaScriptSamples.spec.tsx>>"%LOG%" 2>&1
if errorlevel 1 goto :testfailed
git add -- client/services/examConfigService.ts client/services/examConfigService.spec.ts client/hooks/useExamConfig.ts client/pages/admin/ExamManagement.tsx client/pages/admin/ExamManagement.spec.tsx client/services/sbaScripts.ts client/services/sbaScripts.spec.ts client/components/sba/SbaScriptSamples.tsx client/components/sba/SbaScriptSamples.spec.tsx client/pages/teacher/SbaEntry.tsx client/pages/teacher/ai/EFile.tsx SBA_SCRIPTS_AND_EXAM_CONFIG.md push-sba-scripts-exam-config.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "SBA: sample learner scripts kept in the eFile; one exam configuration per term" -m "SBA entry: under the marks table the teacher scans the marked script of the learner with the highest, an average and the lowest mark of the task, as for assessments. They are filed in the eFile under 11 (v) Scripts Samples (listed and printed with the assessments' scripts). Shown only when the AI server is set up and the teacher has access." -m "Exam configuration: a term has one configuration. Saving a term that already has one edits it instead of adding a version; the admin page shows one card per term; Copy from Previous replaces the target term's configuration; older saved versions are set aside (switched off, not deleted) with a Remove older versions button. Results read the configuration as before." -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p4absHTeDvYJUrvrL5" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%.
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:testfailed
echo  STOPPED: a test failed. Nothing was committed. See push-sba-scripts-exam-config.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-sba-scripts-exam-config.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
