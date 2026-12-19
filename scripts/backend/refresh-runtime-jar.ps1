param(
    [Parameter(Mandatory = $true)]
    [string]$RuntimeJarPath,

    [Parameter(Mandatory = $true)]
    [string]$BackendDir
)

$ErrorActionPreference = 'Stop'

function Get-ModuleJarFiles {
    param(
        [Parameter(Mandatory = $true)]
        [string]$RootDir
    )

    $moduleDirs = Get-ChildItem -Path $RootDir -Directory | Where-Object {
        $_.Name -like 'ballshow-*' -and $_.Name -ne 'ballshow-admin'
    }

    $moduleJars = New-Object System.Collections.Generic.List[System.IO.FileInfo]
    foreach ($moduleDir in $moduleDirs) {
        $targetDir = Join-Path $moduleDir.FullName 'target'
        if (-not (Test-Path -LiteralPath $targetDir)) {
            continue
        }

        $moduleJar = Get-ChildItem -Path $targetDir -Filter "$($moduleDir.Name)-*.jar" -File |
            Where-Object { $_.Name -notlike '*.original' } |
            Sort-Object LastWriteTime -Descending |
            Select-Object -First 1

        if ($moduleJar) {
            $moduleJars.Add($moduleJar) | Out-Null
        }
    }

    return $moduleJars
}

if (-not (Test-Path -LiteralPath $RuntimeJarPath)) {
    throw "Runtime jar not found: $RuntimeJarPath"
}

$jarCommand = (Get-Command jar.exe -ErrorAction Stop).Source
$tempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("ballshow-runtime-refresh-" + [Guid]::NewGuid().ToString('N'))
$tempLibDir = Join-Path $tempRoot 'BOOT-INF\lib'

New-Item -ItemType Directory -Path $tempLibDir -Force | Out-Null

try {
    $moduleJars = Get-ModuleJarFiles -RootDir $BackendDir
    if ($moduleJars.Count -eq 0) {
        Write-Output '[INFO] No local module jars found for runtime refresh.'
        exit 0
    }

    foreach ($moduleJar in $moduleJars) {
        $stagedJar = Join-Path $tempLibDir $moduleJar.Name
        Copy-Item -LiteralPath $moduleJar.FullName -Destination $stagedJar -Force
        $entryName = "BOOT-INF/lib/$($moduleJar.Name)"
        & $jarCommand uf0 $RuntimeJarPath -C $tempRoot $entryName | Out-Null
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to refresh nested module jar: $($moduleJar.Name)"
        }
        Write-Output "[INFO] Refreshed nested module jar: $($moduleJar.Name)"
    }
}
finally {
    if (Test-Path -LiteralPath $tempRoot) {
        Remove-Item -LiteralPath $tempRoot -Recurse -Force
    }
}
