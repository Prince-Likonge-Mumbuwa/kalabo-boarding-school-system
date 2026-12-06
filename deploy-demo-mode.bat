@echo off
rem ======================================================================
rem  Demo mode - one-time set-up on Firebase (see DEMO_MODE.md).
rem  1. creates the Firestore database "demo" if it is missing
rem     (same location as the real database)
rem  2. deploys the rules to BOTH databases, and to the demo database the
rem     same indexes as the real one (the real one's indexes are not touched)
rem  3. tests and deploys the Cloud Function demoSetup
rem  Safe to run again. Output: deploy-demo-mode.log
rem ======================================================================
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0deploy-demo-mode.log"
set "PROJECT=catalyst-f1b1a"
set "FUNCTIONS_DISCOVERY_TIMEOUT=120"
echo Deploy demo mode  %DATE% %TIME%> "%LOG%"
echo.
echo  Setting up demo mode on Firebase. This takes a few minutes.
echo.

echo  1/5 Checking the Firebase CLI and sign-in
call firebase --version >>"%LOG%" 2>&1 || (echo  STOPPED: Firebase CLI not found ^(npm i -g firebase-tools^) & goto :end)
call firebase projects:list --non-interactive >>"%LOG%" 2>&1 || (echo  STOPPED: Firebase sign-in has expired: run  firebase login  then start this again & goto :end)

echo  2/5 The "demo" database
call firebase firestore:databases:list --project %PROJECT% --json > "%TEMP%\kbs_dbs.json" 2>>"%LOG%"
type "%TEMP%\kbs_dbs.json" >>"%LOG%"
findstr /c:"/databases/demo" "%TEMP%\kbs_dbs.json" >nul
if not errorlevel 1 (
  echo     already there
  goto :rules
)
set "LOC="
for /f "usebackq delims=" %%L in (`powershell -NoProfile -Command "$r = (Get-Content -Raw '%TEMP%\kbs_dbs.json' | ConvertFrom-Json).result; @($r.databases) + @($r) | Where-Object { $_ -and $_.name -like '*/databases/(default)' } | Select-Object -First 1 -ExpandProperty locationId"`) do set "LOC=%%L"
if "%LOC%"=="" (echo  STOPPED: could not read the real database's location. See deploy-demo-mode.log & goto :end)
echo     creating it in %LOC% (same place as the real database)
call firebase firestore:databases:create demo --location %LOC% --project %PROJECT% >>"%LOG%" 2>&1 || (echo  STOPPED: could not create the demo database. See deploy-demo-mode.log & goto :end)

:rules
echo  3/5 Rules for both databases
call firebase deploy --only firestore:rules --project %PROJECT% --non-interactive >>"%LOG%" 2>&1 || (echo  STOPPED: rules deploy failed. See deploy-demo-mode.log & goto :end)

echo  4/5 Indexes for the demo database (copied from the real database)
rem The real database keeps its own indexes untouched. The demo database gets
rem the real database's live indexes plus those in firestore.indexes.json.
call firebase firestore:indexes --project %PROJECT% --json > "%TEMP%\kbs_live_idx.json" 2>>"%LOG%" || (echo  STOPPED: could not read the real database's indexes. See deploy-demo-mode.log & goto :end)
node scripts\demo-indexes.mjs "%TEMP%\kbs_live_idx.json" firestore.indexes.json firestore.demo.indexes.json >>"%LOG%" 2>&1 || (echo  STOPPED: could not build the demo indexes. See deploy-demo-mode.log & goto :end)
call firebase deploy --only firestore:demo:indexes --project %PROJECT% --non-interactive >>"%LOG%" 2>&1 || (echo  STOPPED: demo indexes deploy failed. See deploy-demo-mode.log & goto :end)

echo  5/5 The demoSetup Cloud Function (tests first)
pushd "sms-functions\functions"
call npm install --no-audit --no-fund >>"%LOG%" 2>&1 || (popd & echo  STOPPED: npm install failed & goto :end)
call npm test >>"%LOG%" 2>&1 || (popd & echo  STOPPED: function tests failed - nothing deployed & goto :end)
popd
pushd "sms-functions"
call firebase deploy --only functions:demoSetup --project %PROJECT% --non-interactive >>"%LOG%" 2>&1
set "ERR=%ERRORLEVEL%"
popd
if not "%ERR%"=="0" (echo  STOPPED: function deploy failed. See deploy-demo-mode.log & goto :end)

echo ALL DONE>>"%LOG%"
echo.
echo  Done. Demo mode is ready: Admin - Demo mode - Switch this browser to demo mode.
echo  New indexes on the demo database may take a few minutes to finish building.

:end
del /f /q "%TEMP%\kbs_dbs.json" "%TEMP%\kbs_live_idx.json" >nul 2>&1
echo.
timeout /t 10 >nul
endlocal
