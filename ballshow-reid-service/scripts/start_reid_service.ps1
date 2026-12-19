param(
    [int]$Port = 8000
)

$root = Split-Path -Parent $PSScriptRoot
$logDir = Join-Path $root "logs\service"
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$logPath = Join-Path $logDir "reid_service_$timestamp.log"

$existingListener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
    Select-Object -First 1
if ($existingListener) {
    $existingProcess = Get-CimInstance Win32_Process -Filter ("ProcessId = {0}" -f $existingListener.OwningProcess)
    $commandLine = [string]$existingProcess.CommandLine
    $expectedRoot = $root.ToLowerInvariant()
    $normalizedCommandLine = $commandLine.ToLowerInvariant()
    if ($normalizedCommandLine.Contains("uvicorn.exe") -and $normalizedCommandLine.Contains("app.main:app") -and $normalizedCommandLine.Contains($expectedRoot)) {
        Write-Output ("already_running pid={0} port={1}" -f $existingListener.OwningProcess, $Port)
        Write-Output ("command={0}" -f $commandLine)
        exit 0
    }

    Write-Error ("port_in_use port={0} pid={1} command={2}" -f $Port, $existingListener.OwningProcess, $commandLine)
    exit 1
}

$uvCommand = Get-Command uv.exe -ErrorAction SilentlyContinue
if (-not $uvCommand) {
    $uvCommand = Get-Command uv -ErrorAction Stop
}
$uvPath = $uvCommand.Source

$command = "`$env:PYTHONIOENCODING='utf-8'; Set-Location '$root'; & '$uvPath' run uvicorn app.main:app --host 0.0.0.0 --port $Port *>> '$logPath'"
Start-Process -FilePath "powershell.exe" -ArgumentList "-NoProfile", "-Command", $command -WindowStyle Hidden | Out-Null
Write-Output "log=$logPath"
