param()

$root = Split-Path -Parent $PSScriptRoot

& (Join-Path $root "scripts\stop_reid_service.ps1") -Port 8000
Start-Sleep -Seconds 2
& (Join-Path $root "scripts\start_reid_service.ps1")

for ($i = 0; $i -lt 30; $i++) {
    try {
        $response = Invoke-WebRequest -UseBasicParsing "http://localhost:8000/health" -TimeoutSec 3
        if ($response.StatusCode -eq 200) {
            Write-Output "health=ok"
            exit 0
        }
    } catch {
        Start-Sleep -Seconds 2
    }
}

Write-Output "health=timeout"
exit 1
