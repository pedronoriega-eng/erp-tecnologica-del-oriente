# Validación integral 100 % LOCAL (sin depender de GitHub Actions)
# Uso: powershell -ExecutionPolicy Bypass -File scripts\run_local_ci.ps1

$ErrorActionPreference = "Stop"
Write-Host "=== CI LOCAL — ERP TECNOLÓGICA DEL ORIENTE ===" -ForegroundColor Cyan

# 1. Verificación de secretos y archivos prohibidos en Git
Write-Host "[1/4] Verificando higiene de repositorio (sin .env ni credenciales en Git)..." -ForegroundColor Yellow
$tracked = git ls-files
$forbidden = $tracked | Where-Object { $_ -match '(^|/)\.env$|credentials_.*\.md|^_research/|^Acreditación_Alta Calidad/|^_local_storage/' }
if ($forbidden) {
    Write-Error "ARCHIVOS SENSIBLES RASTREADOS EN GIT: $($forbidden -join ', ')"
    exit 1
}
$secretHits = git grep -n -E "(service_role|ETO2026|ETO206|AKIA[0-9A-Z]{16})" -- api/ db/ scheduler/ mcp_server/ 2>$null
if ($secretHits) {
    Write-Error "POSIBLES SECRETOS DETECTADOS EN CÓDIGO:`n$secretHits"
    exit 1
}
Write-Host "  OK: cero archivos sensibles o claves quemadas en Git." -ForegroundColor Green

# 2. Validación de contratos OpenAPI y MCP
Write-Host "[2/4] Validando contratos OpenAPI 3.1 y MCP..." -ForegroundColor Yellow
.venv\Scripts\python.exe scripts\validate_contracts.py
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 3. Pruebas Python (DB/RLS + Solver OR-Tools + API FastAPI + FastMCP)
Write-Host "[3/4] Ejecutando suite completa pytest en local..." -ForegroundColor Yellow
.venv\Scripts\pytest.exe -v tests/
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 4. Compilación Frontend (cuando exista web/ en Act 4.3)
if (Test-Path "web\package.json") {
    Write-Host "[4/4] Compilando frontend React + TypeScript..." -ForegroundColor Yellow
    Push-Location web
    npm run build
    $webExit = $LASTEXITCODE
    Pop-Location
    if ($webExit -ne 0) { exit $webExit }
} else {
    Write-Host "[4/4] Frontend web/ pendiente de Act 4.3 (omitido por ahora)." -ForegroundColor DarkGray
}

Write-Host "=== CI LOCAL COMPLETADO CON ÉXITO ===" -ForegroundColor Green
