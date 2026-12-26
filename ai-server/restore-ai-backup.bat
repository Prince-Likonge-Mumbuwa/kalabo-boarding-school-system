@echo off
rem Puts a backup back, into a new folder beside storage (it never overwrites storage).
rem What it runs: scripts\restore-backup.ps1
title Kalabo AI server - backup
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\restore-backup.ps1"
echo.
pause
