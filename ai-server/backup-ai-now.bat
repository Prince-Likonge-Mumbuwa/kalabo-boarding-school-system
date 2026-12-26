@echo off
rem Makes a backup of the AI server's data right now (to the same folder as the daily backup).
rem What it runs: scripts\backup-storage.ps1 -Action backup
title Kalabo AI server - backup
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\backup-storage.ps1" -Action backup
echo.
pause
