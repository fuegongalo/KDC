@echo off
cd /d "%~dp0"
start "KDC backend" cmd /k "2-start-backend.bat"
start "KDC frontend" /d "%~dp0frontend" cmd /k "npm run dev:phone"
