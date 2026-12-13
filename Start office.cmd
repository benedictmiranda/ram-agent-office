@echo off
title RAM Agent Office
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo The office needs Node.js, and it is not on this laptop. Get it from nodejs.org, then try again.
  pause
  exit /b 1
)
node server\main.js %*
if errorlevel 1 pause
