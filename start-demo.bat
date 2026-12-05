@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo ============================================
echo   DOCK ZERO - local demo
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found.
  echo Install Node.js 20 or newer from https://nodejs.org/en/download
  echo then run this file again.
  echo.
  pause
  exit /b 1
)

if not exist "dist\index.html" (
  echo [ERROR] Build output not found: dist\index.html
  echo Run these two commands in this folder first:
  echo     npm ci
  echo     npm run build
  echo.
  pause
  exit /b 1
)

netstat -ano | findstr ":8300" | findstr "LISTENING" >nul 2>nul
if not errorlevel 1 (
  echo [ERROR] Port 8300 is already in use.
  echo Close the other window serving this project, then run this file again.
  echo.
  pause
  exit /b 1
)

echo Starting server. Keep this window OPEN while demonstrating.
echo Close this window to stop the server.
echo.
if not "%DEMO_NO_BROWSER%"=="1" start "" /min cmd /c "timeout /t 3 >nul & start http://localhost:8300/"
node server/lan.js
echo.
echo Server stopped.
pause
