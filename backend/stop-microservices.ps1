# PowerShell script to stop MPRBMS microservices cleanly
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " Stopping Michael's Private Resort Microservices Backend  " -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan

$services = [ordered]@{
    "operations-service"   = 8086
    "customer-service"     = 8085
    "notification-service" = 8084
    "payment-service"      = 8083
    "reservation-service"  = 8082
    "auth-service"         = 8081
    "api-gateway"          = 8080
    "discovery-service"    = 8761
}

$stoppedCount = 0

foreach ($entry in $services.GetEnumerator()) {
    $svc = $entry.Key
    $port = $entry.Value
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($conns) {
        $pids = $conns | Select-Object -ExpandProperty OwningProcess -Unique
        foreach ($procId in $pids) {
            try {
                $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
                if ($proc) {
                    Write-Host "Stopping $svc on port $port (PID: $procId)..." -ForegroundColor Yellow
                    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
                    $stoppedCount++
                }
            } catch {
                Write-Warning "Could not stop PID $procId for $($svc): $_"
            }
        }
    } else {
        Write-Host "$svc (Port $port) is not running." -ForegroundColor DarkGray
    }
}

if ($stoppedCount -gt 0) {
    Write-Host "`nMicroservices stopped successfully ($stoppedCount process(es) terminated)." -ForegroundColor Green
} else {
    Write-Host "`nNo running microservices found." -ForegroundColor Yellow
}
