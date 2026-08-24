Write-Host "========================================" -ForegroundColor Cyan
Write-Host " SmartMold AI - Plant Control System    " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[1/4] Stopping existing processes on ports 5173 and 8000..." -ForegroundColor Yellow
$ports = @(5173, 8000)
foreach ($port in $ports) {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($conns) {
        foreach ($conn in $conns) {
            $proc = Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue
            if ($proc) {
                Write-Host "      Killing process $($proc.Name) (PID: $($proc.Id)) on port $port" -ForegroundColor Red
                Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
            }
        }
    }
}
Start-Sleep -Seconds 2

Write-Host "[2/4] Starting FastAPI Backend (Port 8000)..." -ForegroundColor Green
$backendArgs = "-NoExit -Command `"cd c:\exp_injection_mould\backend; if (Test-Path venv\Scripts\Activate.ps1) { .\venv\Scripts\Activate.ps1 }; uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload`""
Start-Process powershell -ArgumentList $backendArgs -WindowStyle Minimized

Write-Host "[3/4] Starting Vite Frontend (Port 5173)..." -ForegroundColor Green
$frontendArgs = "-NoExit -Command `"cd c:\exp_injection_mould\frontend; npm run dev`""
Start-Process powershell -ArgumentList $frontendArgs -WindowStyle Minimized

Write-Host "[4/4] Launching Browser..." -ForegroundColor Yellow
Start-Sleep -Seconds 4
Start-Process "http://localhost:5173"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " System Successfully Started!           " -ForegroundColor Cyan
Write-Host " Dashboard: http://localhost:5173       " -ForegroundColor Cyan
Write-Host " API Docs:  http://localhost:8000/docs  " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
