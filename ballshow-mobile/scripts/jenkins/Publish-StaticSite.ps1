$ErrorActionPreference = 'Stop'

param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('AdminFront', 'MobileH5')]
    [string]$Site,

    [string]$ReleaseTag
)

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ScriptsRoot = Split-Path -Parent $ScriptDir
$ProjectRoot = Split-Path -Parent $ScriptsRoot
$WorkspaceDir = Split-Path -Parent $ProjectRoot

. (Join-Path $ScriptDir 'ReleaseCommon.ps1')

switch ($Site) {
    'AdminFront' {
        $prefix = 'publish-admin-front'
        $logFile = Join-Path $ProjectRoot 'logs\publish-admin-front.log'
        $frontRoot = if ($env:BALLSHOW_FRONT_ROOT) { $env:BALLSHOW_FRONT_ROOT } else { Join-Path $WorkspaceDir 'ballshow-front\BallShow' }
        $distDir = Join-Path $frontRoot 'dist'
        $distIndex = Join-Path $distDir 'index.html'
        $outputRoot = Join-Path $ProjectRoot 'dist\admin-front-release'
        $archivePrefix = 'ballshow-admin-front'
        $envFile = Join-Path $ScriptsRoot 'admin-front-release.env.local'
        $host = 'ADMIN_FRONT_RELEASE_HOST'
        $user = 'ADMIN_FRONT_RELEASE_USER'
        $port = 'ADMIN_FRONT_RELEASE_PORT'
        $target = 'ADMIN_FRONT_RELEASE_DIR'
        $stage = 'ADMIN_FRONT_RELEASE_STAGE_DIR'
        $url = 'ADMIN_FRONT_RELEASE_URL'
        $defaultHost = 'api.hooppupil.me'
        $defaultPort = '22'
        $defaultTarget = '/www/wwwroot/ballshow-front-admin'
        $defaultStage = '/root/server-release/front'
        $defaultUrl = 'https://admin.hooppupil.me'
    }
    'MobileH5' {
        $prefix = 'publish-mobile-h5'
        $logFile = Join-Path $ProjectRoot 'logs\publish-mobile-h5.log'
        $distDir = Join-Path $ProjectRoot 'dist\build\h5'
        $distIndex = Join-Path $distDir 'index.html'
        $outputRoot = Join-Path $ProjectRoot 'dist\mobile-h5-release'
        $archivePrefix = 'ballshow-mobile-h5'
        $envFile = Join-Path $ScriptsRoot 'mobile-h5-release.env.local'
        $host = 'MOBILE_H5_RELEASE_HOST'
        $user = 'MOBILE_H5_RELEASE_USER'
        $port = 'MOBILE_H5_RELEASE_PORT'
        $target = 'MOBILE_H5_RELEASE_DIR'
        $stage = 'MOBILE_H5_RELEASE_STAGE_DIR'
        $url = 'MOBILE_H5_RELEASE_URL'
        $defaultHost = 'api.hooppupil.me'
        $defaultPort = '22'
        $defaultTarget = '/www/wwwroot/ballshow-mobile-h5'
        $defaultStage = '/root/server-release/mobile-h5'
        $defaultUrl = 'https://hooppupil.me'
    }
}

Start-ReleaseLog -LogFile $logFile
Import-EnvFile -Path $envFile

if ([string]::IsNullOrWhiteSpace($ReleaseTag)) {
    $ReleaseTag = Get-Date -Format 'yyyyMMdd-HHmmss'
}

$releaseHost = Get-SettingValue -Name $host -DefaultValue $defaultHost
$releaseUser = Get-SettingValue -Name $user -DefaultValue 'root'
$releasePort = Get-SettingValue -Name $port -DefaultValue $defaultPort
$releaseDir = Get-SettingValue -Name $target -DefaultValue $defaultTarget
$stageDir = Get-SettingValue -Name $stage -DefaultValue $defaultStage
$healthUrl = Get-SettingValue -Name $url -DefaultValue $defaultUrl
$sshKeyFile = [Environment]::GetEnvironmentVariable('SSH_KEY_FILE', 'Process')

Assert-PathExists -Path $distIndex -Prefix $prefix

$releasePath = Join-Path $outputRoot $ReleaseTag
$archivePath = Join-Path $releasePath ("{0}-{1}.tar.gz" -f $archivePrefix, $ReleaseTag)

Write-ReleaseLog -Prefix $prefix -Message "start packaging: $ReleaseTag"
New-EmptyDirectory -Path $releasePath -Prefix $prefix
New-TarGzArchive -SourceRoot $distDir -RelativePath '.' -ArchivePath $archivePath -Prefix $prefix
Assert-PathExists -Path $archivePath -Prefix $prefix

$sshCmd = Resolve-Executable -Names @('ssh.exe', 'ssh') -Prefix $prefix
$scpCmd = Resolve-Executable -Names @('scp.exe', 'scp') -Prefix $prefix
$remoteTarget = '{0}@{1}' -f $releaseUser, $releaseHost
$remoteStageDir = ('{0}/{1}' -f $stageDir.TrimEnd('/'), $ReleaseTag)
$remoteStageDirArg = Format-RemoteArgument -Value $remoteStageDir
$releaseDirArg = Format-RemoteArgument -Value $releaseDir
$archiveNameArg = Format-RemoteArgument -Value ([System.IO.Path]::GetFileName($archivePath))

Invoke-SshCommand `
    -SshCommand $sshCmd `
    -RemoteTarget $remoteTarget `
    -Port $releasePort `
    -KeyFile $sshKeyFile `
    -RemoteCommand ("mkdir -p {0} {1}" -f $remoteStageDirArg, $releaseDirArg) `
    -WorkingDirectory $ProjectRoot `
    -Prefix $prefix `
    -Description 'create remote directories'

Invoke-ScpUpload `
    -ScpCommand $scpCmd `
    -SourceFiles @($archivePath) `
    -RemoteTarget $remoteTarget `
    -RemoteDirectory $remoteStageDir `
    -Port $releasePort `
    -KeyFile $sshKeyFile `
    -WorkingDirectory $ProjectRoot `
    -Prefix $prefix `
    -Description 'upload release archive'

Invoke-SshCommand `
    -SshCommand $sshCmd `
    -RemoteTarget $remoteTarget `
    -Port $releasePort `
    -KeyFile $sshKeyFile `
    -RemoteCommand ("tar -xzf {0}/{1} -C {2}" -f $remoteStageDirArg, $archiveNameArg, $releaseDirArg) `
    -WorkingDirectory $ProjectRoot `
    -Prefix $prefix `
    -Description 'extract release archive'

if (-not [string]::IsNullOrWhiteSpace($healthUrl)) {
    $healthUrlArg = Format-RemoteArgument -Value $healthUrl
    Invoke-SshCommand `
        -SshCommand $sshCmd `
        -RemoteTarget $remoteTarget `
        -Port $releasePort `
        -KeyFile $sshKeyFile `
        -RemoteCommand ("curl -fsS {0}" -f $healthUrlArg) `
        -WorkingDirectory $ProjectRoot `
        -Prefix $prefix `
        -Description 'verify remote url'
}
else {
    Invoke-SshCommand `
        -SshCommand $sshCmd `
        -RemoteTarget $remoteTarget `
        -Port $releasePort `
        -KeyFile $sshKeyFile `
        -RemoteCommand ("test -f {0}/index.html" -f $releaseDirArg) `
        -WorkingDirectory $ProjectRoot `
        -Prefix $prefix `
        -Description 'verify remote index'
}

Write-ReleaseLog -Prefix $prefix -Message ("published to {0}" -f $releaseDir)
