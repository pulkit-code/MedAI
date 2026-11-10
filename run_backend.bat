@echo off
echo ========================================================
echo Starting HospitalDocAI FastAPI Backend Service...
echo ========================================================
cd /d "%~dp0\backend"
call "..\venv\Scripts\activate.bat"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8005 --reload
pause
