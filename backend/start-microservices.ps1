# PowerShell script to launch MPRBMS microservices silently in the background
param(
    [switch]$Tabbed,           # Optional: spawn Windows Terminal with tabs
    [switch]$SeparateWindows,  # Optional: spawn 8 separate terminal windows
    [switch]$Daemon            # Optional: keep script running in background monitor loop
)

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " Starting Michael's Private Resort Microservices Backend  " -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan

$root = $PSScriptRoot
$logDir = Join-Path $root "logs"
if (-not (Test-Path $logDir)) {
    New-Item -ItemType Directory -Path $logDir -Force | Out-Null
}

# Helper to stop any existing process occupying a port before launching a new service
function Ensure-PortAvailable ($port, $serviceName) {
    $connections = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($connections) {
        $pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
        foreach ($procId in $pids) {
            try {
                $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
                if ($proc) {
                    Write-Host "[Port $port] Stopping previous instance of $serviceName (PID $procId)..." -ForegroundColor DarkYellow
                    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
                    Start-Sleep -Milliseconds 400
                }
            } catch {}
        }
    }
}

# Load TiDB Cloud environment variables if tidb.env exists
$envFile = Join-Path $root "tidb.env"
if (Test-Path $envFile) {
    Write-Host "[TiDB Cloud] Loading configuration from tidb.env..." -ForegroundColor Magenta
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $varName = $parts[0].Trim()
            $varVal = $parts[1].Trim()
            if ($varVal.StartsWith("<") -and $varVal.EndsWith(">")) {
                $varVal = $varVal.Substring(1, $varVal.Length - 2)
            }
            [System.Environment]::SetEnvironmentVariable($varName, $varVal, "Process")
        }
    }
    Write-Host "[TiDB Cloud] Target Host: $env:TIDB_HOST (Port: $env:TIDB_PORT)" -ForegroundColor Magenta
} else {
    Write-Host "[Local DB] tidb.env not found. Defaulting to local MySQL (localhost:3306)." -ForegroundColor Yellow
}

# Construct robust JVM System Properties passed to every microservice
$jvmSysProps = "-Xms64m -Xmx256m"
if ($env:TIDB_HOST) {
    $jvmSysProps += " -DTIDB_HOST=$env:TIDB_HOST -DTIDB_PORT=$env:TIDB_PORT -DTIDB_USER=$env:TIDB_USER -DTIDB_PASSWORD=$env:TIDB_PASSWORD -DTIDB_USE_SSL=$env:TIDB_USE_SSL -DTIDB_SSL_MODE=$env:TIDB_SSL_MODE"
}
if ($env:MAIL_HOST) {
    $cleanMailPass = if ($env:MAIL_PASSWORD) { $env:MAIL_PASSWORD.Replace(" ", "").Trim() } else { "" }
    $jvmSysProps += " -DMAIL_ENABLED=$env:MAIL_ENABLED -DMAIL_HOST=$env:MAIL_HOST -DMAIL_PORT=$env:MAIL_PORT -DMAIL_USERNAME=$env:MAIL_USERNAME `"-DMAIL_PASSWORD=$cleanMailPass`" -DMAIL_FROM=$env:MAIL_FROM"
}
if ($env:META_APP_ID) {
    $jvmSysProps += " -DMETA_APP_ID=$env:META_APP_ID -DMETA_APP_SECRET=$env:META_APP_SECRET"
}
if ($env:TEXTBEE_API_KEY) {
    $cleanTextBeeKey = $env:TEXTBEE_API_KEY.Trim()
    $cleanDeviceId = if ($env:TEXTBEE_DEVICE_ID) { $env:TEXTBEE_DEVICE_ID.Trim() } else { "" }
    $cleanWebhookSecret = if ($env:TEXTBEE_WEBHOOK_SECRET) { $env:TEXTBEE_WEBHOOK_SECRET.Trim() } else { "" }
    $jvmSysProps += " `"-DTEXTBEE_API_KEY=$cleanTextBeeKey`" `"-DTEXTBEE_DEVICE_ID=$cleanDeviceId`" `"-DTEXTBEE_WEBHOOK_SECRET=$cleanWebhookSecret`""
}
$jvmSysProps += " -DEUREKA_ENABLED=false"

# Microservices list
$serviceDefinitions = @(
    @{ name = "discovery-service";    port = 8761; title = "Eureka Discovery Service" },
    @{ name = "api-gateway";          port = 8080; title = "API Gateway" },
    @{ name = "auth-service";         port = 8081; title = "Auth Service" },
    @{ name = "reservation-service";  port = 8082; title = "Reservation Service" },
    @{ name = "payment-service";      port = 8083; title = "Payment Service" },
    @{ name = "notification-service"; port = 8084; title = "Notification Service" },
    @{ name = "customer-service";     port = 8085; title = "Customer Service" },
    @{ name = "operations-service";   port = 8086; title = "Operations Service" }
)

# Step 1: Clean up any stale instances occupying the microservice ports
Write-Host "`n[1/3] Checking and freeing microservice ports..." -ForegroundColor Cyan
foreach ($svc in $serviceDefinitions) {
    Ensure-PortAvailable -port $svc.port -serviceName $svc.name
}

if ($SeparateWindows) {
    # Mode A: 8 separate open windows (if explicitly requested)
    Write-Host "[Mode] Spawning 8 separate terminal windows..." -ForegroundColor Yellow
    foreach ($svc in $serviceDefinitions) {
        Write-Host "Launching $($svc.name) (Port $($svc.port))..." -ForegroundColor Cyan
        $jarPath = Join-Path $root "$($svc.name)\target\$($svc.name)-1.0.0-SNAPSHOT.jar"
        $cmd = if (Test-Path $jarPath) { "java $jvmSysProps -jar `"$jarPath`"" } else { "cmd.exe /c mvnw.cmd -pl $($svc.name) spring-boot:run" }
        Start-Process powershell -ArgumentList "-ExecutionPolicy", "Bypass", "-NoExit", "-Command", "cd '$root'; $cmd"
        Start-Sleep -Seconds 2
    }
} elseif ($Tabbed) {
    # Mode B: Windows Terminal with tabs (if explicitly requested)
    Write-Host "[Mode] Spawning 1 Windows Terminal with 8 tabs..." -ForegroundColor Yellow
    $wtArgs = @("-w", "new")
    $first = $true
    foreach ($svc in $serviceDefinitions) {
        $svcName = $svc.name
        $port = $svc.port
        $title = "$svcName ($port)"
        $jarPath = Join-Path $root "$svcName\target\$svcName-1.0.0-SNAPSHOT.jar"
        $cmd = if (Test-Path $jarPath) { "java $jvmSysProps -jar `"$jarPath`"" } else { "cmd.exe /c mvnw.cmd -pl $svcName spring-boot:run" }
        $tabScript = "cd '$root'; $cmd"
        if ($first) {
            $wtArgs += @("--title", $title, "-d", $root, "powershell", "-ExecutionPolicy", "Bypass", "-NoExit", "-Command", $tabScript)
            $first = $false
        } else {
            $wtArgs += ";"
            $wtArgs += @("new-tab", "--title", $title, "-d", $root, "powershell", "-ExecutionPolicy", "Bypass", "-NoExit", "-Command", $tabScript)
        }
    }
    Start-Process wt.exe -ArgumentList $wtArgs
} else {
    # DEFAULT MODE: 100% Background Execution (0 terminal windows spawned)
    Write-Host "[Mode] Silent Background Execution (0 spawned terminals)" -ForegroundColor Green

    # Launch function for a service
    function Start-BackendService ($svcName, $port, $logName) {
        $jarPath = Join-Path $root "$svcName\target\$svcName-1.0.0-SNAPSHOT.jar"
        $svcLog = Join-Path $logDir $logName
        if (Test-Path $jarPath) {
            Write-Host "  -> [Port $port] $svcName (JAR mode -> logs\$logName)..." -ForegroundColor Green
            Start-Process cmd.exe -WindowStyle Hidden -ArgumentList "/c", "java $jvmSysProps -jar `"$jarPath`" > `"$svcLog`" 2>&1"
        } else {
            Write-Host "  -> [Port $port] $svcName (Maven mode -> logs\$logName)..." -ForegroundColor Yellow
            Start-Process cmd.exe -WindowStyle Hidden -ArgumentList "/c", "mvnw.cmd -pl $svcName spring-boot:run > `"$svcLog`" 2>&1"
        }
    }

    # 1. Launch Eureka Discovery Service
    Write-Host "`n[2/3] Launching Core Infrastructure in background..." -ForegroundColor Cyan
    Start-BackendService -svcName "discovery-service" -port 8761 -logName "discovery-service.log"
    Write-Host "     Waiting 5s for Eureka to initialize..." -ForegroundColor DarkGray
    Start-Sleep -Seconds 5

    # 2. Launch API Gateway
    Start-BackendService -svcName "api-gateway" -port 8080 -logName "api-gateway.log"
    Write-Host "     Waiting 3s for API Gateway..." -ForegroundColor DarkGray
    Start-Sleep -Seconds 3

    # 3. Launch Domain Microservices
    Write-Host "`n[3/3] Launching Domain Microservices in background..." -ForegroundColor Cyan
    $domainServices = @(
        @{ name = "auth-service";         port = 8081 },
        @{ name = "reservation-service";  port = 8082 },
        @{ name = "payment-service";      port = 8083 },
        @{ name = "notification-service"; port = 8084 },
        @{ name = "customer-service";     port = 8085 },
        @{ name = "operations-service";   port = 8086 }
    )

    foreach ($s in $domainServices) {
        Start-BackendService -svcName $s.name -port $s.port -logName "$($s.name).log"
        Start-Sleep -Seconds 2
    }
}

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host " All 8 Microservices are running in the background! " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "Eureka Dashboard: http://localhost:8761" -ForegroundColor Yellow
Write-Host "API Gateway:      http://localhost:8080" -ForegroundColor Yellow
Write-Host "`nUseful commands:" -ForegroundColor Cyan
Write-Host " * View live logs for any service:  Get-Content -Wait .\logs\<service-name>.log" -ForegroundColor White
Write-Host " * Stop all running microservices:  .\stop-microservices.ps1" -ForegroundColor White
Write-Host "==========================================================`n" -ForegroundColor Green

if ($Daemon) {
    Write-Host "[Daemon Mode] Microservices supervisor is active. Keeping process alive." -ForegroundColor Green
    while ($true) {
        Start-Sleep -Seconds 30
    }
}

