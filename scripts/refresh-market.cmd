@echo off
setlocal
set "web_repo=%~dp0.."
uv run --locked --python 3.10 --project "%web_repo%\..\ebay_prusa_scrapper" prusa-market collect --web-data "%web_repo%\public\data"
if errorlevel 1 pause
