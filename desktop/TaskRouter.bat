@echo off
if "%~1"=="hidden" goto run
wscript //nologo "%~dp0launch-hidden.vbs" "%~f0"
exit /b

:run
"C:\Users\drewd\.hermes\tools\node-26.12.1-win32-x64\node.exe" "%~dp0launch.js"
