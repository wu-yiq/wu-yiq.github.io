@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js 18 or newer is required.
  goto :fail
)
node.exe build.cjs
if errorlevel 1 goto :fail
echo.
echo Preview: %CD%\index.html
if /i not "%~1"=="--quiet" start "" "%CD%\index.html"
popd
if /i not "%~1"=="--quiet" pause
exit /b 0
:fail
popd
if /i not "%~1"=="--quiet" pause
exit /b 1
