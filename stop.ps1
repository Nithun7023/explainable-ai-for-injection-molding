Write-Host "========================================" -ForegroundColor Cyan
Write-Host " Stopping SmartMold AI System...        " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$ports = @(5173, 8000)
$processesKilled = 0

foreach ($port in $ports) {
    Write-Host "Checking port $port..." -ForegroundColor Yellow
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($conns) {
        foreach ($conn in $conns) {
            $proc = Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue
            if ($proc) {
                Write-Host "  -> Killing process $($proc.Name) (PID: $($proc.Id)) on port $port" -ForegroundColor Red
                Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
                $processesKilled++
            }
        }
    } else {
        Write-Host "  -> No processes found on port $port." -ForegroundColor Gray
    }
}

Write-Host ""
if ($processesKilled -gt 0) {
    Write-Host "Successfully stopped $processesKilled process(es)." -ForegroundColor Green
} else {
    Write-Host "System is already stopped." -ForegroundColor Green
}
Write-Host "========================================" -ForegroundColor Cyan
