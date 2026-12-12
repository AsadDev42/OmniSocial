@echo off
cd /d "%~dp0"
echo.
echo  Set the WhatsApp tool login password
echo  ---------------------------------------
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0set-owner-password.ps1"
echo.
pause
