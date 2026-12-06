@echo off
rem Commits and pushes: SBA for learners who change schools - marks brought from the
rem previous school (transfer in) and the printed SBA record (transfer out). See
rem SBA_TRANSFERS.md. No new packages to install. No Firestore rules to deploy.
rem Output: push-sba-transfers.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-sba-transfers.log"
set "BRANCH=mnakwebwa-contribution"
echo Push SBA transfers  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the SBA transfer changes to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
echo ==== tests>>"%LOG%"
call pnpm exec vitest --run client/services/sbaTransfer.spec.ts>>"%LOG%" 2>&1
if errorlevel 1 goto :testfailed
git add -- client/types/sba.ts client/services/sbaTransfer.ts client/services/sbaTransfer.spec.ts client/services/sbaService.ts client/services/pdf/sbaPDF.ts client/components/sba/LearnerSbaDialog.tsx client/components/LearnersListView.tsx client/pages/admin/ClassManagement.tsx client/pages/teacher/MyClass.tsx client/components/admissions/AdmissionsWorkspace.tsx client/pages/teacher/SbaEntry.tsx SBA_TRANSFERS.md push-sba-transfers.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "SBA for learners who change schools: marks from the previous school, and a printed record for transfers out" -m "Transfer in: the learner's SBA button (admin learners list, My Class, and Admissions after a transfer-in admission) records the previous school and the task marks per subject and form up to the learner's form. They are written into the learner's normal SBA records (own marks win; carried marks fill gaps; saving again corrects them), totals recomputed, with a transferIn note of the school and exactly which marks were carried. SBA Entry shows 'Transferred in from ...'." -m "Transfer out: 'Transfer record (print)' downloads an A4 SBA record - form totals, SBA %%, weighted, level and every task mark, carried marks marked with a dagger, signatures and stamp box. The archive warning reminds to print it first." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p3daBfKCZZ76yTQsn4" >>"%LOG%" 2>&1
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
echo  STOPPED: a test failed. Nothing was committed. See push-sba-transfers.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-sba-transfers.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
