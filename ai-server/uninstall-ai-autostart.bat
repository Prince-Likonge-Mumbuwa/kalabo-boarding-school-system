@echo off
rem Undoes install-ai-autostart.bat: the AI server no longer starts with Windows.
rem What it runs: scripts\ai-server-control.ps1 -Action uninstall   (see AI_SERVER_AUTOSTART.md)
title Kalabo AI server - remove autostart
rem A task that runs as SYSTEM can only be controlled by an administrator: ask for that first.
net session >nul 2>&1
if errorlevel 1 (
  echo Asking Windows for administrator rights...
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
echo.
echo  Kalabo AI server - remove autostart
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\ai-server-control.ps1" -Action uninstall
echo.
pause
