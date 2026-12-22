@echo off
cd /d "%~dp0"
echo Iniciando ERP Tecnologica del Oriente en local...
powershell -ExecutionPolicy Bypass -File "%~dp0scripts\start_local.ps1"
timeout /t 4 /nobreak >nul
start "" "http://127.0.0.1:5173"
