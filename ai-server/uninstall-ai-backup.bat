@echo off
rem Switches the daily backup off (backups already made are kept).
rem What it runs: scripts\backup-storage.ps1 -Action uninstall
title Kalabo AI server - backup
rem The backup runs as a Windows task (SYSTEM), which needs administrator rights to set up and run.
net session >nul 2>&1
if errorlevel 1 (
  echo Asking Windows for administrator rights...
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\backup-storage.ps1" -Action uninstall
echo.
pause
