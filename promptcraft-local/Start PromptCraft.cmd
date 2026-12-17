@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
    python -m venv .venv
    if errorlevel 1 goto failed
)
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto failed
echo Open http://127.0.0.1:8765 once the server starts.
".venv\Scripts\python.exe" -m uvicorn app:app --port 8765
if errorlevel 1 goto failed
exit /b 0
:failed
echo Check Python 3.12 is installed and port 8765 is available. See README.md.
pause
exit /b 1
