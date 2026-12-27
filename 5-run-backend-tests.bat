@echo off
cd /d "%~dp0backend"
.venv\Scripts\python.exe -c "import alembic, uvicorn, fastapi" 2>nul
if errorlevel 1 (
  echo The backend packages are not installed. Run 1-setup-backend.bat first.
  pause
  exit /b 1
)
.venv\Scripts\python.exe -m pytest
pause
