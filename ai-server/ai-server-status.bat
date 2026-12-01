@echo off
rem Shows whether the AI server, ChromaDB and the Cloudflare tunnel are running, and the last log lines.
rem What it runs: scripts\ai-server-control.ps1 -Action status   (see AI_SERVER_AUTOSTART.md)
title Kalabo AI server - status
rem A task that runs as SYSTEM can only be controlled by an administrator: ask for that first.
net session >nul 2>&1
if errorlevel 1 (
  echo Asking Windows for administrator rights...
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
echo.
echo  Kalabo AI server - status
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\ai-server-control.ps1" -Action status
echo.
pause
