@echo off
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  start "" http://127.0.0.1:8000/play.html
  python -m http.server 8000 --bind 127.0.0.1
  exit /b
)

where py >nul 2>nul
if %errorlevel%==0 (
  start "" http://127.0.0.1:8000/play.html
  py -m http.server 8000 --bind 127.0.0.1
  exit /b
)

echo No Python found. Open play.html directly in your browser.
pause
