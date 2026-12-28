@echo off
rem Starts the local web and opens it in the browser. Closing this window stops it.
title TFT Meta - cierra esta ventana para apagar la web
cd /d "%~dp0"

rem Already running: just open it.
curl -s -o nul --max-time 3 http://localhost:5173/
if not errorlevel 1 (
    start "" http://localhost:5173/
    exit /b
)

rem Vite opens the browser by itself when it is ready.
call npm run dev
if errorlevel 1 pause
