@echo off
echo ========================================================
echo Starting HospitalDocAI Full Stack Platform...
echo ========================================================

start "HospitalDocAI - Backend API (Port 8005)" cmd /k "cd /d %~dp0\backend && call ..\venv\Scripts\activate.bat && python -m uvicorn app.main:app --host 127.0.0.1 --port 8005 --reload"

timeout /t 3 /nobreak >nul

start "HospitalDocAI - React UI (Port 5173)" cmd /k "cd /d %~dp0\frontend && npm run dev"

echo.
echo HospitalDocAI is starting up!
echo - FastAPI Backend: http://127.0.0.1:8005 (Docs at http://127.0.0.1:8005/docs)
echo - React Frontend:  http://localhost:5173
echo.
pause
