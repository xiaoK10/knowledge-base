@echo off
cd /d "%~dp0"
echo Starting Knowledge Base Backend...
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
pause
