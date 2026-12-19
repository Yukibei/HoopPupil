param(
    [switch]$SkipTests = $true
)

$ErrorActionPreference = "Stop"

# Ensure script runs from backend root.
Set-Location -Path $PSScriptRoot

# Optional local secret file (gitignored).
$localSecretFile = Join-Path $PSScriptRoot "local-secrets.ps1"
if (Test-Path $localSecretFile) {
    . $localSecretFile
}

$optionalEnv = @("KLING_ACCESS_KEY", "KLING_SECRET_KEY", "DASHSCOPE_API_KEY")
$missing = @()
foreach ($name in $optionalEnv) {
    if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name, "Process"))) {
        $missing += $name
    }
}
if ($missing.Count -gt 0) {
    Write-Host "Optional env not set (AI 功能可能不可用): $($missing -join ', ')" -ForegroundColor DarkGray
}

Write-Host "Starting ballshow-admin..." -ForegroundColor Green

# 先在根目录构建依赖，再在 ballshow-admin 下运行，避免 spring-boot:run 被应用到父 pom
& mvn install -pl ballshow-admin -am "-DskipTests=$($SkipTests)" -q
if ($LASTEXITCODE -ne 0) {
    throw "Maven install failed"
}

$adminDir = Join-Path $PSScriptRoot "ballshow-admin"
Push-Location $adminDir
try {
    $mvnArgs = @("spring-boot:run")
    if ($SkipTests) {
        $mvnArgs += "-DskipTests"
    }
    & mvn @mvnArgs
} finally {
    Pop-Location
}
