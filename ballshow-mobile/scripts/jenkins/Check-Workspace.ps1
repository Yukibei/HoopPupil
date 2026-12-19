$ErrorActionPreference = 'Stop'

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ScriptsRoot = Split-Path -Parent $ScriptDir
$ProjectRoot = Split-Path -Parent $ScriptsRoot
$WorkspaceDir = Split-Path -Parent $ProjectRoot

. (Join-Path $ScriptDir 'ReleaseCommon.ps1')

$Prefix = 'check-workspace'
$LogFile = Join-Path $ProjectRoot 'logs\check-workspace.log'
Start-ReleaseLog -LogFile $LogFile

$backendRoot = if ($env:BALLSHOW_BACK_ROOT) { $env:BALLSHOW_BACK_ROOT } else { Join-Path $WorkspaceDir 'ballshow-back\BallShow' }
$frontRoot = if ($env:BALLSHOW_FRONT_ROOT) { $env:BALLSHOW_FRONT_ROOT } else { Join-Path $WorkspaceDir 'ballshow-front\BallShow' }
$reidRoot = if ($env:BALLSHOW_REID_ROOT) { $env:BALLSHOW_REID_ROOT } else { Join-Path $WorkspaceDir 'ballshow-reid-service' }
$transreidRoot = if ($env:TRANSREID_ROOT) { $env:TRANSREID_ROOT } else { Join-Path $WorkspaceDir 'TransReID-master_clean' }

Assert-PathExists -Path (Join-Path $backendRoot 'pom.xml') -Prefix $Prefix
Assert-PathExists -Path (Join-Path $frontRoot 'package.json') -Prefix $Prefix
Assert-PathExists -Path (Join-Path $reidRoot 'requirements.txt') -Prefix $Prefix
Assert-PathExists -Path (Join-Path $transreidRoot 'pre_weight') -Prefix $Prefix

Write-ReleaseLog -Prefix $Prefix -Message 'workspace check passed'
