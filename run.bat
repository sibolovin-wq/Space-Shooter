@echo off
REM Start Python HTTP server in the background
cd /d "%~dp0"
start /b python -m http.server 8000

REM Wait a moment for server to start
timeout /t 2 /nobreak

REM Open Chrome
start chrome http://localhost:8000

REM Keep window open to show status
echo Server started on http://localhost:8000
echo Close this window when done playing
pause
