@echo off
rem ======================================================================
rem  Demo mode - one-time set-up on Firebase (see DEMO_MODE.md).
rem  1. creates the Firestore database "demo" if it is missing
rem     (same location as the real database)
rem  2. deploys the rules and indexes to BOTH databases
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

echo  1/4 Checking the Firebase CLI and sign-in
call firebase --version >>"%LOG%" 2>&1 || (echo  STOPPED: Firebase CLI not found ^(npm i -g firebase-tools^) & goto :end)
call firebase projects:list --non-interactive >>"%LOG%" 2>&1 || (echo  STOPPED: Firebase sign-in has expired: run  firebase login  then start this again & goto :end)

echo  2/4 The "demo" database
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
echo  3/4 Rules and indexes for both databases
call firebase deploy --only firestore --project %PROJECT% --non-interactive >>"%LOG%" 2>&1 || (echo  STOPPED: rules/indexes deploy failed. See deploy-demo-mode.log & goto :end)

echo  4/4 The demoSetup Cloud Function (tests first)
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
del /f /q "%TEMP%\kbs_dbs.json" >nul 2>&1
echo.
timeout /t 10 >nul
endlocal
