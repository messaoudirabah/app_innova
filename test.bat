@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo   INNOVA SYSTEME - Execution des Tests Automatises
echo ========================================================
echo.

echo [1/2] Tests Backend Pytest...
python -m pytest backend/tests/test_workflow.py -v
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Les tests backend ont echoue.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo [2/2] Validation TypeScript et Compilation Frontend (Vite)...
cd frontend && call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] La compilation frontend a echoue.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo ========================================================
echo   TOUS LES TESTS ONT REUSSI AVEC SUCCES (100%%) !
echo ========================================================
pause
