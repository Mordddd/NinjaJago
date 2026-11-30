@echo off
title Ninja Heroes New Era - Web Lokal
cd /d "%~dp0"

echo ================================================
echo   Ninja Heroes New Era - port web lokal
echo   Server: http://localhost:8123/index.html
echo   Tutup jendela ini untuk mematikan server.
echo ================================================
echo.

start "" cmd /c "timeout /t 2 >nul & start "" http://localhost:8123/index.html"

where python >nul 2>nul
if errorlevel 1 goto pakai_py
python -m http.server 8123
goto selesai

:pakai_py
py -3 -m http.server 8123
goto selesai

:selesai
echo.
echo Server berhenti.
pause
