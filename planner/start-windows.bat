@echo off
chcp 65001 >nul
title Embroidery Planner
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo   Python is not installed. Install it and tick "Add python.exe to PATH", then run this again.
  start "" https://www.python.org/downloads/
  pause
  exit /b 1
)
if not exist .venv\Scripts\python.exe python -m venv .venv
.venv\Scripts\python -c "import ortools" 2>nul || .venv\Scripts\python -m pip install -r requirements.txt
if errorlevel 1 (
  echo   Install failed. Check the internet connection and try again.
  pause
  exit /b 1
)
start "" http://localhost:8000
.venv\Scripts\python server.py
echo   The planner stopped. Press any key to close this window.
pause >nul
