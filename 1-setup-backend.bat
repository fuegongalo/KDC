@echo off
cd /d "%~dp0backend"
py -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
if errorlevel 1 (
  echo Setup failed. Send a screenshot of this window.
  pause
  exit /b 1
)
if not exist .env copy .env.example .env
echo.
echo Backend setup done.
pause
