$ErrorActionPreference = 'Stop'

param([string]$ReleaseTag)

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ScriptsRoot = Split-Path -Parent $ScriptDir
$ProjectRoot = Split-Path -Parent $ScriptsRoot

. (Join-Path $ScriptDir 'ReleaseCommon.ps1')

$Prefix = 'publish-server'
$LogFile = Join-Path $ProjectRoot 'logs\publish-server.log'
Start-ReleaseLog -LogFile $LogFile

if ([string]::IsNullOrWhiteSpace($ReleaseTag)) {
    $ReleaseTag = Get-Date -Format 'yyyyMMdd-HHmmss'
}

Import-EnvFile -Path (Join-Path $ScriptsRoot 'server-release.env.local')

$releaseHost = Get-SettingValue -Name 'SERVER_RELEASE_HOST' -DefaultValue 'api.hooppupil.me'
$releaseUser = Get-SettingValue -Name 'SERVER_RELEASE_USER' -DefaultValue 'root'
$releasePort = Get-SettingValue -Name 'SERVER_RELEASE_PORT' -DefaultValue '22'
$releaseBaseDir = Get-SettingValue -Name 'SERVER_RELEASE_DIR' -DefaultValue '/root/server-release'
$apiUrl = Get-SettingValue -Name 'SERVER_RELEASE_API_URL' -DefaultValue 'https://api.hooppupil.me'
$sshKeyFile = [Environment]::GetEnvironmentVariable('SSH_KEY_FILE', 'Process')

& (Join-Path $ScriptDir 'Package-ServerRelease.ps1') -ReleaseTag $ReleaseTag

$releaseDir = Join-Path $ProjectRoot ("dist\server-release\{0}" -f $ReleaseTag)
$backendTar = Join-Path $releaseDir ("ballshow-backend-{0}.tar.gz" -f $ReleaseTag)
$reidTar = Join-Path $releaseDir ("ballshow-reid-{0}.tar.gz" -f $ReleaseTag)
$installer = Join-Path $releaseDir 'server-release.sh'

Assert-PathExists -Path $backendTar -Prefix $Prefix
Assert-PathExists -Path $reidTar -Prefix $Prefix
Assert-PathExists -Path $installer -Prefix $Prefix

$sshCmd = Resolve-Executable -Names @('ssh.exe', 'ssh') -Prefix $Prefix
$scpCmd = Resolve-Executable -Names @('scp.exe', 'scp') -Prefix $Prefix
$remoteTarget = '{0}@{1}' -f $releaseUser, $releaseHost
$remoteReleaseDir = ('{0}/{1}' -f $releaseBaseDir.TrimEnd('/'), $ReleaseTag)
$remoteReleaseDirArg = Format-RemoteArgument -Value $remoteReleaseDir
$backendNameArg = Format-RemoteArgument -Value ([System.IO.Path]::GetFileName($backendTar))
$reidNameArg = Format-RemoteArgument -Value ([System.IO.Path]::GetFileName($reidTar))
$apiUrlArg = Format-RemoteArgument -Value $apiUrl

Invoke-SshCommand `
    -SshCommand $sshCmd `
    -RemoteTarget $remoteTarget `
    -Port $releasePort `
    -KeyFile $sshKeyFile `
    -RemoteCommand ("mkdir -p {0}" -f $remoteReleaseDirArg) `
    -WorkingDirectory $ProjectRoot `
    -Prefix $Prefix `
    -Description 'create remote release directory'

Invoke-ScpUpload `
    -ScpCommand $scpCmd `
    -SourceFiles @($backendTar, $reidTar, $installer) `
    -RemoteTarget $remoteTarget `
    -RemoteDirectory $remoteReleaseDir `
    -Port $releasePort `
    -KeyFile $sshKeyFile `
    -WorkingDirectory $ProjectRoot `
    -Prefix $Prefix `
    -Description 'upload server release files'

Invoke-SshCommand `
    -SshCommand $sshCmd `
    -RemoteTarget $remoteTarget `
    -Port $releasePort `
    -KeyFile $sshKeyFile `
    -RemoteCommand ("cd {0} && bash server-release.sh install {1} {2}" -f $remoteReleaseDirArg, $backendNameArg, $reidNameArg) `
    -WorkingDirectory $ProjectRoot `
    -Prefix $Prefix `
    -Description 'run remote install'

Invoke-SshCommand `
    -SshCommand $sshCmd `
    -RemoteTarget $remoteTarget `
    -Port $releasePort `
    -KeyFile $sshKeyFile `
    -RemoteCommand 'curl -fsS http://127.0.0.1:8000/health' `
    -WorkingDirectory $ProjectRoot `
    -Prefix $Prefix `
    -Description 'verify reid health'

Invoke-SshCommand `
    -SshCommand $sshCmd `
    -RemoteTarget $remoteTarget `
    -Port $releasePort `
    -KeyFile $sshKeyFile `
    -RemoteCommand ("curl -fsS {0}" -f $apiUrlArg) `
    -WorkingDirectory $ProjectRoot `
    -Prefix $Prefix `
    -Description 'verify admin api health'

Write-ReleaseLog -Prefix $Prefix -Message ("published to {0}" -f $remoteReleaseDir)
