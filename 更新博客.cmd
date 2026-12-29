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
node.exe build.cjs --no-examples
if errorlevel 1 goto :fail
echo.
echo Preview: site\index.html
echo GitHub Pages: publish\index.html
popd
if /i not "%~1"=="--quiet" pause
exit /b 0
:fail
popd
if /i not "%~1"=="--quiet" pause
exit /b 1
