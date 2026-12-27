@echo off
cd /d "%~dp0backend"
.venv\Scripts\python.exe -c "import alembic, uvicorn, fastapi" 2>nul
if errorlevel 1 (
  echo The backend packages are not installed. Run 1-setup-backend.bat first.
  pause
  exit /b 1
)
.venv\Scripts\python.exe -m alembic upgrade head
if errorlevel 1 (
  echo Database update failed. Send a screenshot of this window.
  pause
  exit /b 1
)
.venv\Scripts\python.exe -m uvicorn app.main:app --reload
