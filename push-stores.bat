@echo off
rem Commits and pushes the school Stores module: stock, requisitions that the Head/Deputy approves,
rem the ledger sheet, and the Stores officer role. See STORES.md.
rem No new packages. DEPLOY THE FIRESTORE RULES (deploy-firestore-rules.bat) before using the pages.
rem Output: push-stores.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-stores.log"
set "BRANCH=mnakwebwa-contribution"
echo Push stores module  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the Stores module to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
echo ==== tests>>"%LOG%"
call pnpm exec vitest --run client/services/storesPlan.spec.ts client/services/storesService.spec.ts client/components/stores/StoresWorkspace.spec.tsx client/components/DashboardLayout.spec.tsx>>"%LOG%" 2>&1
if errorlevel 1 goto :testfailed
git add -- client/types/stores.ts client/services/storesPlan.ts client/services/storesPlan.spec.ts client/services/storesService.ts client/services/storesService.spec.ts client/services/storesExport.ts client/hooks/useStoresOfficer.ts client/components/stores/storesUi.tsx client/components/stores/StockTab.tsx client/components/stores/RequestsTab.tsx client/components/stores/LedgerTab.tsx client/components/stores/StoresWorkspace.tsx client/components/stores/StoresWorkspace.spec.tsx client/pages/admin/Stores.tsx client/pages/teacher/Stores.tsx client/App.tsx client/components/DashboardLayout.tsx client/components/DashboardLayout.spec.tsx client/components/admissions/TeacherRolesSection.tsx client/services/auditService.ts firestore.rules firestore-tests/stores.rules.emulator.ts STORES.md push-stores.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Stores: stock, requisitions approved by the Head or Deputy, ledger sheet, stores officer role" -m "A teacher the admin makes stores officer keeps the school stores: adds items, records goods received and issues approved requests. Any teacher can ask for stock; an admin (Head or Deputy) approves or turns down; only then can the officer issue. Every receipt, issue and write-off is a ledger line written together with the balance change in one transaction, and lines are never edited or deleted. The ledger sheet follows the paper Stores Ledger Sheet and exports to CSV or print. New Firestore rules for stores_items, stores_movements, stores_requisitions, stores_counters (deploy them before use)." -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p4absHTeDvYJUrvrL5" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%.
echo  NEXT: run deploy-firestore-rules.bat so the Stores pages can read and write.
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:testfailed
echo  STOPPED: a test failed. Nothing was committed. See push-stores.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-stores.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
