@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\next\dist\bin\next" (
 echo Install project dependencies with npm ci first.
 pause
 exit /b 1
)
if not exist ".next\BUILD_ID" (
 call npm run build
 if errorlevel 1 (
  pause
  exit /b 1
 )
)
node tools\local-lab.mjs
if errorlevel 1 pause
