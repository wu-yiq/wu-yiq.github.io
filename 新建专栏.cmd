@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
node.exe manage.cjs column
set "result=%errorlevel%"
popd
pause
exit /b %result%
