Write-Host "========================================================" -ForegroundColor Green
Write-Host "  INNOVA SYSTEME - Demarrage de la plateforme" -ForegroundColor Green
Write-Host "========================================================"
Set-Location $PSScriptRoot

Write-Host "[1/2] Lancement du Backend FastAPI..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

Write-Host "[2/2] Lancement du Frontend Vite..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev"

Start-Sleep -Seconds 3
Start-Process "http://localhost:5173"

