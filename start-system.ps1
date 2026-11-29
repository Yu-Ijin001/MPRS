# ==============================================================================
# Michael's Private Resort Booking Management System (MPRBMS)
# Smart System Launcher (Docker Compose with Automatic Local Java Fallback)
# ==============================================================================
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " Michael's Private Resort - Smart System Launcher         " -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan

# Ensure Docker CLI path is loaded in current PowerShell session
$dockerBinPath = "C:\Program Files\Docker\Docker\resources\bin"
if ((Test-Path "$dockerBinPath\docker.exe") -and ($env:Path -notlike "*$dockerBinPath*")) {
    $env:Path += ";$dockerBinPath"
}

$dockerCmd = Get-Command docker -ErrorAction SilentlyContinue

if ($dockerCmd) {
    Write-Host "[Docker Detected] Checking if Docker Desktop engine is running..." -ForegroundColor Green
    docker info *> $null
    if ($LASTEXITCODE -ne 0) {
        $desktopExe = "C:\Program Files\Docker\Docker\Docker Desktop.exe"
        if (Test-Path $desktopExe) {
            Write-Host "[Docker Engine] Starting Docker Desktop in the background..." -ForegroundColor Yellow
            Start-Process $desktopExe
            Write-Host "Waiting up to 45 seconds for Docker Engine to initialize..." -ForegroundColor Cyan
            for ($i = 0; $i -lt 45; $i++) {
                Start-Sleep -Seconds 1
                docker info *> $null
                if ($LASTEXITCODE -eq 0) { break }
            }
        }
    }

    docker info *> $null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[Docker Mode] Building and starting containers via docker compose..." -ForegroundColor Green
        Set-Location $PSScriptRoot
        docker compose up -d --build
        exit 0
    } else {
        Write-Host "[Notice] Docker Desktop engine is still starting up." -ForegroundColor Yellow
        Write-Host "Launching Native Local Microservices Mode right now so your system is online immediately..." -ForegroundColor Cyan
    }
} else {
    Write-Host "[Notice] Docker CLI not found." -ForegroundColor Yellow
    Write-Host "Launching Native Local Microservices Mode (start-microservices.ps1)..." -ForegroundColor Cyan
}

& "$PSScriptRoot\backend\start-microservices.ps1"
