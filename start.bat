@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is needed to run this local server: https://nodejs.org
  echo You can also use any static server, for example: npx serve .
  pause
  exit /b 1
)
node server/index.mjs --open
pause
