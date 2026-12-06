@echo off
cd /d "%~dp0"
if exist "dist-desktop\INNOVA SYSTEME 1.0.0.exe" (
    start "" "dist-desktop\INNOVA SYSTEME 1.0.0.exe"
) else (
    npx electron .
)

