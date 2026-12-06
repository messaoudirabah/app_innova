@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo   INNOVA SYSTEME - Plateforme Entreprise et Workflow
echo ========================================================
echo.

echo [1/2] Demarrage du Backend FastAPI (Port 8000)...
start "INNOVA Backend [FastAPI]" cmd /k "cd backend && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

echo [2/2] Demarrage du Frontend Vite (Port 5173)...
start "INNOVA Frontend [Vite]" cmd /k "cd frontend && npm run dev"

timeout /t 3 /nobreak > nul

echo.
echo ========================================================
echo   Lancement effectue avec succes !
echo   - Backend API      : http://127.0.0.1:8000
echo   - Swagger Docs     : http://127.0.0.1:8000/api/v1/docs
echo   - Application Web  : http://localhost:5173
echo ========================================================
echo.

start http://localhost:5173
pause
