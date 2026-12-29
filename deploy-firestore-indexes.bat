@echo off
rem ======================================================================
rem  Deploy the Firestore indexes only (firestore.indexes.json).
rem  Added 29 Dec 2026: teachers list (by name), teachers of a class,
rem  sponsor list, exam set-ups. Without them those lists can fail or be slow.
rem  Firebase builds new indexes in a few minutes. It does NOT delete indexes
rem  made by hand in the console (it only warns about them in the log).
rem  Safe to run again. Log: deploy-firestore-indexes.log
rem ======================================================================
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0deploy-firestore-indexes.log"
set "PROJECT=catalyst-f1b1a"
echo Firestore indexes deploy  %DATE% %TIME%> "%LOG%"
echo.
echo  Deploying the Firestore indexes for Kalabo Boarding Secondary...
echo.
call firebase --version >>"%LOG%" 2>&1 || (echo  STOPPED: Firebase CLI not found ^(npm i -g firebase-tools^) & goto :end)
call firebase projects:list --non-interactive >>"%LOG%" 2>&1 || (echo  STOPPED: Firebase sign-in has expired: run  firebase login  then start this again & goto :end)
call firebase deploy --only firestore:indexes --project %PROJECT% --non-interactive >>"%LOG%" 2>&1
if errorlevel 1 (echo  STOPPED: the indexes were not deployed - see deploy-firestore-indexes.log & goto :end)
echo ALL DONE>>"%LOG%"
echo  Done. Firebase is building the new indexes (a few minutes).
:end
echo.
pause
endlocal
