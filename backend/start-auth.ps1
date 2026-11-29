# PowerShell script to cleanly start auth-service with TiDB Cloud environment variables
$root = $PSScriptRoot
$envFile = Join-Path $root "tidb.env"
$envSetup = ""

if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $k = $parts[0].Trim()
            $v = $parts[1].Trim()
            [System.Environment]::SetEnvironmentVariable($k, $v, "Process")
            $envSetup += "`$env:$k='$v'; "
        }
    }
}

$logFile = Join-Path $root "logs\auth-service.log"
Start-Process powershell -WindowStyle Hidden -ArgumentList "-ExecutionPolicy", "Bypass", "-Command", "cd '$root'; $envSetup cmd.exe /c mvnw.cmd -pl auth-service spring-boot:run *> `"$logFile`""
Write-Host "Auth Service launched in background. Monitoring port 8081..."
