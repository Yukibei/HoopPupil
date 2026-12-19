param(
    [Parameter(Mandatory = $true)]
    [string]$WorkingDirectory,

    [Parameter(Mandatory = $true)]
    [string]$ViteEntryPath,

    [Parameter(Mandatory = $true)]
    [string]$LogPath,

    [Parameter(Mandatory = $true)]
    [string]$ErrorLogPath
)

$arguments = @($ViteEntryPath, '--force')
$process = Start-Process -FilePath 'node' `
    -WorkingDirectory $WorkingDirectory `
    -ArgumentList $arguments `
    -WindowStyle Hidden `
    -RedirectStandardOutput $LogPath `
    -RedirectStandardError $ErrorLogPath `
    -PassThru

Write-Output $process.Id
[Environment]::Exit(0)
