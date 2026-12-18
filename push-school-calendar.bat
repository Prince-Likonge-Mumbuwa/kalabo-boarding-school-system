@echo off
rem Commits and pushes the School calendar: the admin sets when each term opens and closes
rem (Settings -> School calendar), so the system knows the real term, week and "schools closed". See SCHOOL_CALENDAR.md.
rem No new packages. No Firestore rules change (system/* is already admin-write, signed-in read).
rem Output: push-school-calendar.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-school-calendar.log"
set "BRANCH=mnakwebwa-contribution"
echo Push school calendar  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the School calendar to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
echo ==== tests>>"%LOG%"
call pnpm exec vitest --run client/utils/academicTerm.spec.ts client/services/nerveCentre.spec.ts client/components/DashboardLayout.spec.tsx client/pages/AdminDashboard.spec.tsx>>"%LOG%" 2>&1
if errorlevel 1 goto :testfailed
git add -- client/utils/academicTerm.ts client/utils/academicTerm.spec.ts client/hooks/useAcademicTerm.ts client/services/schoolCalendarService.ts client/components/app/SchoolCalendarSync.tsx client/components/settings/SchoolCalendarCard.tsx client/App.tsx client/pages/Settings.tsx client/services/nerveCentre.ts client/services/nerveCentre.spec.ts client/hooks/useNerveCentre.ts client/pages/AdminDashboard.tsx client/components/nerve/NervePanels.tsx client/pages/TeacherDashboard.tsx SCHOOL_CALENDAR.md push-school-calendar.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "School calendar: Ministry of Education term dates built in (2026-2030); admin can still set and change them" -m "Settings -> School calendar lets an admin enter the opening and closing date of each term, per year (Firestore system/school_calendar). The current term is now the latest term that has opened and stays current over the holiday; the week counts from the opening day and stops at the last week; after the closing date the dashboards show Schools closed and when the next term opens, instead of Week 15. Terms without dates keep the old fixed months." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%.
echo  NEXT: in the app, Settings -^> School calendar: enter the term dates and save.
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:testfailed
echo  STOPPED: a test failed. Nothing was committed. See push-school-calendar.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-school-calendar.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
