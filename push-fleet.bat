@echo off
rem Commits and pushes the vehicle and genset log books: journeys, fuel coupons, service record,
rem printable log book, and the Transport officer role. See FLEET.md.
rem No new packages. DEPLOY THE FIRESTORE RULES (deploy-firestore-rules.bat) before using the pages.
rem Output: push-fleet.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-fleet.log"
set "BRANCH=mnakwebwa-contribution"
echo Push fleet log books  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the log books to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
echo ==== tests>>"%LOG%"
call pnpm exec vitest --run client/services/fleetPlan.spec.ts client/services/fleetService.spec.ts client/components/fleet/FleetWorkspace.spec.tsx client/components/DashboardLayout.spec.tsx>>"%LOG%" 2>&1
if errorlevel 1 goto :testfailed
git add -- client/types/fleet.ts client/services/fleetPlan.ts client/services/fleetPlan.spec.ts client/services/fleetService.ts client/services/fleetService.spec.ts client/services/fleetExport.ts client/hooks/useTransportOfficer.ts client/components/fleet/fleetUi.tsx client/components/fleet/LogTab.tsx client/components/fleet/FuelTab.tsx client/components/fleet/ServiceTab.tsx client/components/fleet/AssetsTab.tsx client/components/fleet/FleetWorkspace.tsx client/components/fleet/FleetWorkspace.spec.tsx client/pages/admin/Transport.tsx client/pages/teacher/Transport.tsx client/App.tsx client/components/DashboardLayout.tsx client/components/DashboardLayout.spec.tsx client/components/admissions/TeacherRolesSection.tsx client/services/auditService.ts firestore.rules firestore-tests/fleet.rules.emulator.ts FLEET.md push-fleet.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Transport: vehicle and genset log books, fuel coupons, service record, transport officer role" -m "A teacher the admin makes transport officer fills the log book for the school vehicle and genset on behalf of the driver: journeys (the meter cannot go back, unrecorded gaps are flagged), fuel received on coupons (a coupon is used once, consumption is worked out tank to tank), and the service record with a service-due warning. The Head or Deputy can read everything and void a wrong line with a reason; lines are never edited or deleted. The printout follows the paper Ministry of Education log book. New Firestore rules for fleet_assets, fleet_trips, fleet_fuel and fleet_services (deploy them before use)." -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p4absHTeDvYJUrvrL5" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%.
echo  NEXT: run deploy-firestore-rules.bat so the Transport pages can read and write.
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:testfailed
echo  STOPPED: a test failed. Nothing was committed. See push-fleet.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-fleet.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
