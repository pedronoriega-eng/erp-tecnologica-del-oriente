# Arranque 100 % LOCAL del ERP (Postgres Docker + FastAPI :8000 + Frontend :5173)
# Uso: powershell -ExecutionPolicy Bypass -File scripts\start_local.ps1

$ErrorActionPreference = "Stop"
Write-Host "=== ARRANQUE LOCAL — ERP TECNOLÓGICA DEL ORIENTE ===" -ForegroundColor Cyan

# 1. Verificar Docker y levantar PostgreSQL 15
docker info --format "{{.ServerVersion}}" 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Iniciando Docker Desktop..." -ForegroundColor Yellow
    Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    for ($i=1; $i -le 24; $i++) {
        Start-Sleep -Seconds 3
        docker info --format "{{.ServerVersion}}" 2>$null | Out-Null
        if ($LASTEXITCODE -eq 0) { break }
    }
}

docker compose up -d postgres
for ($j=1; $j -le 25; $j++) {
    docker exec erp_to_postgres pg_isready -U postgres -d erp_to 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { break }
    Start-Sleep -Seconds 1
}
Write-Host "PostgreSQL 15 listo en localhost:54322" -ForegroundColor Green

# 2. Levantar FastAPI en nueva ventana o segundo plano
Write-Host "Iniciando Backend FastAPI en http://localhost:8000 (Swagger: http://localhost:8000/docs)..." -ForegroundColor Yellow
Start-Process -FilePath ".venv\Scripts\uvicorn.exe" -ArgumentList "api.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload"

# 3. Levantar Frontend React si ya existe web/
if (Test-Path "web\package.json") {
    Write-Host "Iniciando Frontend React en http://localhost:5173..." -ForegroundColor Yellow
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "cd /d web && npm run dev"
} else {
    Write-Host "Nota: Frontend web/ se construye en Act 4.3. Mientras tanto puedes abrir .stitch\designs\index.html" -ForegroundColor DarkGray
}

Write-Host "Entorno local arriba." -ForegroundColor Green
