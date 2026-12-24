@echo off
rem Local preview of the app with sample data. Close this window to stop it.
cd /d "%~dp0"
start "" http://localhost:8123/preview.html
python -m http.server 8123 --bind 127.0.0.1
