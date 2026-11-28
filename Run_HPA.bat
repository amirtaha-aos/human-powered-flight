@echo off
cd /d "%~dp0"
py -3 -B hpa3d\app.py --port 0
pause
