@echo off
rem Stops the AI server and ChromaDB until the next restart of the computer (or restart-ai-server.bat).
rem What it runs: scripts\ai-server-control.ps1 -Action stop   (see AI_SERVER_AUTOSTART.md)
title Kalabo AI server - stop
rem A task that runs as SYSTEM can only be controlled by an administrator: ask for that first.
net session >nul 2>&1
if errorlevel 1 (
  echo Asking Windows for administrator rights...
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
echo.
echo  Kalabo AI server - stop
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\ai-server-control.ps1" -Action stop
echo.
pause
