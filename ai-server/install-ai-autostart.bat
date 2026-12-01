@echo off
rem Run ONCE: makes the AI server start by itself every time this computer turns on (no sign-in needed), then starts it now.
rem What it runs: scripts\ai-server-control.ps1 -Action install   (see AI_SERVER_AUTOSTART.md)
title Kalabo AI server - start with Windows
rem A task that runs as SYSTEM can only be controlled by an administrator: ask for that first.
net session >nul 2>&1
if errorlevel 1 (
  echo Asking Windows for administrator rights...
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
echo.
echo  Kalabo AI server - start with Windows
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\ai-server-control.ps1" -Action install
echo.
pause
