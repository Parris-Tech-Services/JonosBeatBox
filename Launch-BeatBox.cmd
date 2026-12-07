@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1 && (py -3 --version >nul 2>&1 && goto py)
where python >nul 2>&1 && (python --version >nul 2>&1 && goto python)
echo Python not found. Opening the offline HTML file directly.
echo If microphone access is blocked, use a supported browser or install Python 3.
start "" "%~dp0index.html"
exit /b
:py
start "BeatBox local server" cmd /k py -3 -m http.server 8765 --bind 127.0.0.1
goto open
:python
start "BeatBox local server" cmd /k python -m http.server 8765 --bind 127.0.0.1
:open
timeout /t 2 /nobreak >nul
start "" http://localhost:8765/index.html
endlocal
