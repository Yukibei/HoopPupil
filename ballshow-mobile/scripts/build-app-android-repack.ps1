param(
  [string]$SourceApk = '',
  [string]$WgtDir = '',
  [string]$OutputDir = ''
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ScriptDir
$LogsDir = Join-Path $RootDir 'logs'
$LogFile = Join-Path $LogsDir 'build-app-android-repack.log'
$PoseModelRelativePath = 'static\models\pose_landmarker_lite.task'
$PoseModelApkEntryPathTemplate = 'assets/apps/{0}/www/static/models/pose_landmarker_lite.task'
$AllowStaleTemplateApk = @('1', 'true', 'yes', 'on') -contains ([string]$env:BALLSHOW_ALLOW_STALE_TEMPLATE_APK).ToLowerInvariant()
$AllowCustomBaseTemplateApk = @('1', 'true', 'yes', 'on') -contains ([string]$env:BALLSHOW_ALLOW_CUSTOM_BASE_TEMPLATE_APK).ToLowerInvariant()
$CustomBaseApkNamePattern = '(?i)(^|[\\/_\-])(android_)?debug([\\/_\-]|$|\.apk$)'
$CustomBaseApkPathPattern = '(?i)[\\/]dist[\\/](debug|cache[\\/]apk)[\\/]'

New-Item -ItemType Directory -Force -Path $LogsDir | Out-Null

function Append-LogLine {
  param([string]$Message)

  $normalized = ($Message -replace "`0", '') + [Environment]::NewLine
  $encoding = New-Object System.Text.UTF8Encoding($true)

  for ($attempt = 0; $attempt -lt 6; $attempt++) {
    try {
      [System.IO.File]::AppendAllText($LogFile, $normalized, $encoding)
      return
    }
    catch [System.IO.IOException] {
      if ($attempt -ge 5) {
        throw
      }
      Start-Sleep -Milliseconds (80 * ($attempt + 1))
    }
  }
}

function Write-Log {
  param([string]$Message)

  $line = "[build-app-android-repack] $Message"
  Write-Host $line
  Append-LogLine $line
}

function Fail {
  param([string]$Message)

  Write-Log "ERROR: $Message"
  throw $Message
}

function Resolve-FirstExistingPath {
  param([string[]]$Candidates)

  foreach ($candidate in $Candidates) {
    if ([string]::IsNullOrWhiteSpace($candidate)) {
      continue
    }

    if (Test-Path -LiteralPath $candidate) {
      return (Resolve-Path -LiteralPath $candidate).Path
    }
  }

  return $null
}

function Get-OptionalPropertyValue {
  param(
    [object]$Object,
    [string]$Name
  )

  if ($null -eq $Object) {
    return $null
  }

  $property = $Object.PSObject.Properties[$Name]
  if ($null -eq $property) {
    return $null
  }

  return $property.Value
}

function Test-IsCustomBaseTemplateApk {
  param([string]$ApkPath)

  if ([string]::IsNullOrWhiteSpace($ApkPath)) {
    return $false
  }

  $fileName = [System.IO.Path]::GetFileName($ApkPath)
  if ($fileName -match $CustomBaseApkNamePattern) {
    return $true
  }

  $normalizedPath = $ApkPath.Replace([char]92, '/')
  if ($normalizedPath -match $CustomBaseApkPathPattern) {
    return $true
  }

  return $false
}

function Resolve-LatestTemplateApk {
  param([string[]]$CandidateDirs)

  $apkCandidates = @()

  foreach ($dir in $CandidateDirs) {
    if ([string]::IsNullOrWhiteSpace($dir)) {
      continue
    }

    if (-not (Test-Path -LiteralPath $dir)) {
      continue
    }

    $apkCandidates += Get-ChildItem -LiteralPath $dir -Filter '*.apk' -File
  }

  $skippedDebugApks = @()
  $sortedCandidates = $apkCandidates | Sort-Object LastWriteTime -Descending

  foreach ($candidate in $sortedCandidates) {
    if ($null -eq $candidate) {
      continue
    }

    if (-not $AllowCustomBaseTemplateApk -and (Test-IsCustomBaseTemplateApk -ApkPath $candidate.FullName)) {
      $skippedDebugApks += $candidate.FullName
      continue
    }

    if ($skippedDebugApks.Count -gt 0) {
      foreach ($skipped in $skippedDebugApks) {
        Write-Log ("skip custom-base template apk (set BALLSHOW_ALLOW_CUSTOM_BASE_TEMPLATE_APK=1 to override): {0}" -f $skipped)
      }
    }

    return $candidate.FullName
  }

  if ($skippedDebugApks.Count -gt 0) {
    foreach ($skipped in $skippedDebugApks) {
      Write-Log ("skip custom-base template apk (set BALLSHOW_ALLOW_CUSTOM_BASE_TEMPLATE_APK=1 to override): {0}" -f $skipped)
    }
    Fail 'No production-signed APK shell was found in dist/release/apk or dist/cloud-build. Custom-base / debug APKs were skipped because BALLSHOW_ALLOW_CUSTOM_BASE_TEMPLATE_APK is not set. Run a clean cloud build with BALLSHOW_APP_CUSTOM_BASE=false first.'
  }

  return $null
}

function Test-IsRuntimeBundleManifest {
  param([string]$ManifestPath)

  if (-not (Test-Path -LiteralPath $ManifestPath)) {
    return $false
  }

  try {
    $manifest = Get-Content -LiteralPath $ManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
  }
  catch {
    return $false
  }

  if ($null -ne $manifest.'@platforms') {
    return $false
  }

  return (
    -not [string]::IsNullOrWhiteSpace([string]$manifest.launch_path) -and
    $null -ne $manifest.plus -and
    $null -ne $manifest.plus.launchwebview -and
    $null -ne $manifest.plus.'uni-app'
  )
}

function Test-HasBundleCoreFiles {
  param([string]$BundleDir)

  $requiredFiles = @(
    'app-service.js',
    'app-config-service.js',
    '__uniappview.html',
    'manifest.json',
    $PoseModelRelativePath
  )

  foreach ($file in $requiredFiles) {
    if (-not (Test-Path -LiteralPath (Join-Path $BundleDir $file))) {
      return $false
    }
  }

  return $true
}

function Assert-BundleContainsPoseModel {
  param([string]$BundleDir)

  $modelPath = Join-Path $BundleDir $PoseModelRelativePath
  if (-not (Test-Path -LiteralPath $modelPath)) {
    Fail "pose model asset missing from bundle dir: $modelPath"
  }

  $modelFile = Get-Item -LiteralPath $modelPath
  if ($modelFile.Length -le 0) {
    Fail "pose model asset is empty: $modelPath"
  }

  Write-Log ("verified pose model asset in bundle dir: {0} ({1} bytes)" -f $modelPath, $modelFile.Length)
}

function Resolve-BundleDir {
  param(
    [string]$RootDir,
    [string]$AppId,
    [string]$ExplicitDir
  )

  $candidates = if ([string]::IsNullOrWhiteSpace($ExplicitDir)) {
    @(
      (Join-Path $RootDir 'dist\build\app'),
      (Join-Path $RootDir 'dist\build\app-plus'),
      (Join-Path $RootDir "dist\cache\wgt\$AppId")
    )
  } else {
    @($ExplicitDir)
  }

  foreach ($candidate in $candidates) {
    $resolved = Resolve-FirstExistingPath -Candidates @($candidate)
    if ([string]::IsNullOrWhiteSpace($resolved)) {
      continue
    }

    if (Test-HasBundleCoreFiles -BundleDir $resolved) {
      return $resolved
    }

    Write-Log "skip invalid bundle dir: $resolved"
  }

  return $null
}

function Invoke-ExternalCommand {
  param(
    [string]$FilePath,
    [string[]]$Arguments
  )

  Write-Log ("run: {0} {1}" -f $FilePath, ($Arguments -join ' '))

  $output = & $FilePath @Arguments 2>&1
  if ($null -ne $output) {
    $output | ForEach-Object {
      $line = $_.ToString()
      Write-Host $line
      Append-LogLine $line
    }
  }

  if ($LASTEXITCODE -ne 0) {
    Fail ("command failed with exit code: {0}" -f $LASTEXITCODE)
  }
}

function Get-RelativeZipPath {
  param(
    [string]$BaseDir,
    [string]$FilePath
  )

  $baseUri = [System.Uri]([IO.Path]::GetFullPath($BaseDir).TrimEnd('\') + '\')
  $fileUri = [System.Uri]([IO.Path]::GetFullPath($FilePath))
  $relative = $baseUri.MakeRelativeUri($fileUri).ToString()
  return [System.Uri]::UnescapeDataString($relative).Replace('\', '/')
}

function Update-ApkWithWgt {
  param(
    [string]$TemplateApk,
    [string]$WgtRoot,
    [string]$TargetApk,
    [string]$AppId,
    [string]$JarPath,
    [bool]$DesiredRuntimeSplashAutoclose,
    [bool]$DesiredRuntimeSplashWaiting
  )

  $overlayRoot = Join-Path ([System.IO.Path]::GetDirectoryName($TargetApk)) ("jar-overlay-" + [Guid]::NewGuid().ToString('N'))
  $overlayEntryRoot = Join-Path $overlayRoot "assets\apps\$AppId\www"
  $bundleManifestPath = Join-Path $WgtRoot 'manifest.json'
  $apkPoseModelEntry = $PoseModelApkEntryPathTemplate -f $AppId

  try {
    Copy-Item -LiteralPath $TemplateApk -Destination $TargetApk -Force
    New-Item -ItemType Directory -Force -Path $overlayEntryRoot | Out-Null

    $runtimeManifestText = New-RuntimeBundleManifestText `
      -TemplateApk $TemplateApk `
      -AppId $AppId `
      -BundleManifestPath $bundleManifestPath `
      -DesiredRuntimeSplashAutoclose $DesiredRuntimeSplashAutoclose `
      -DesiredRuntimeSplashWaiting $DesiredRuntimeSplashWaiting
    $runtimeManifestTarget = Join-Path $overlayEntryRoot 'manifest.json'
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($runtimeManifestTarget, ($runtimeManifestText + [Environment]::NewLine), $utf8NoBom)

    $wgtFiles = Get-ChildItem -LiteralPath $WgtRoot -File -Recurse | Sort-Object FullName
    foreach ($file in $wgtFiles) {
      $relativePath = Get-RelativeZipPath -BaseDir $WgtRoot -FilePath $file.FullName
      if ($relativePath -eq 'manifest.json') {
        continue
      }

      $overlayTarget = Join-Path $overlayEntryRoot ($relativePath -replace '/', '\')
      $overlayTargetDir = Split-Path -Parent $overlayTarget
      New-Item -ItemType Directory -Force -Path $overlayTargetDir | Out-Null
      Copy-Item -LiteralPath $file.FullName -Destination $overlayTarget -Force
    }

    $overlayModelPath = Join-Path $overlayEntryRoot $PoseModelRelativePath
    if (-not (Test-Path -LiteralPath $overlayModelPath)) {
      Fail "overlay missing pose model asset before APK update: $overlayModelPath"
    }

    Invoke-ExternalCommand -FilePath $JarPath -Arguments @(
      '--update',
      '--file',
      $TargetApk,
      '-C',
      $overlayRoot,
      'assets'
    )

    Assert-ApkContainsEntry -ApkPath $TargetApk -EntryPath $apkPoseModelEntry
  }
  finally {
    if (Test-Path -LiteralPath $overlayRoot) {
      Remove-Item -LiteralPath $overlayRoot -Recurse -Force
    }
  }
}

function New-RuntimeBundleManifestText {
  param(
    [string]$TemplateApk,
    [string]$AppId,
    [string]$BundleManifestPath,
    [bool]$DesiredRuntimeSplashAutoclose,
    [bool]$DesiredRuntimeSplashWaiting
  )

  $runtimeManifest = $null

  if (Test-IsRuntimeBundleManifest -ManifestPath $BundleManifestPath) {
    Write-Log "bundle manifest is runtime manifest, use bundle manifest as base"
    $runtimeManifest = Get-Content -LiteralPath $BundleManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
  }
  else {
    Write-Log "bundle manifest is not runtime manifest, patch template runtime manifest"
    $templateManifestText = Read-ApkBundleEntryText -ApkPath $TemplateApk -EntryPattern "assets/apps/$AppId/www/manifest.json"
    $runtimeManifest = $templateManifestText | ConvertFrom-Json
  }

  $runtimeManifestPlus = Get-OptionalPropertyValue -Object $runtimeManifest -Name 'plus'
  if ($null -eq $runtimeManifestPlus) {
    $runtimeManifest | Add-Member -NotePropertyName 'plus' -NotePropertyValue ([pscustomobject]@{}) -Force
    $runtimeManifestPlus = Get-OptionalPropertyValue -Object $runtimeManifest -Name 'plus'
  }

  $runtimeManifestSplashscreen = Get-OptionalPropertyValue -Object $runtimeManifestPlus -Name 'splashscreen'
  if ($null -eq $runtimeManifestSplashscreen) {
    $runtimeManifestPlus | Add-Member -NotePropertyName 'splashscreen' -NotePropertyValue ([pscustomobject]@{}) -Force
    $runtimeManifestSplashscreen = Get-OptionalPropertyValue -Object $runtimeManifestPlus -Name 'splashscreen'
  }

  $runtimeManifestSplashscreen | Add-Member -NotePropertyName 'autoclose' -NotePropertyValue $DesiredRuntimeSplashAutoclose -Force
  $runtimeManifestSplashscreen | Add-Member -NotePropertyName 'waiting' -NotePropertyValue $DesiredRuntimeSplashWaiting -Force

  return ($runtimeManifest | ConvertTo-Json -Depth 100)
}

function New-BundleSnapshot {
  param(
    [string]$SourceDir,
    [string]$SnapshotRoot
  )

  $snapshotDir = Join-Path $SnapshotRoot ("bundle-snapshot-" + [Guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Force -Path $snapshotDir | Out-Null

  Get-ChildItem -LiteralPath $SourceDir -Force | ForEach-Object {
    $destination = Join-Path $snapshotDir $_.Name
    Copy-Item -LiteralPath $_.FullName -Destination $destination -Recurse -Force
  }

  return $snapshotDir
}

function Resolve-AndroidSigningConfig {
  param([psobject]$ManifestObject)

  $androidConfig = $null
  if ($null -ne $ManifestObject.plus -and $null -ne $ManifestObject.plus.distribute) {
    $androidConfig = $ManifestObject.plus.distribute.android
  }

  if ($null -eq $androidConfig -and $null -ne $ManifestObject.'app-plus' -and $null -ne $ManifestObject.'app-plus'.distribute) {
    $androidConfig = $ManifestObject.'app-plus'.distribute.android
  }

  if ($null -eq $androidConfig) {
    Fail 'Android signing config was not found in manifest.json'
  }

  return $androidConfig
}

function Resolve-DesiredRuntimeSplashAutoclose {
  param([psobject]$ManifestObject)

  $plusConfig = Get-OptionalPropertyValue -Object $ManifestObject -Name 'plus'
  $plusSplashscreen = Get-OptionalPropertyValue -Object $plusConfig -Name 'splashscreen'
  $plusAutoclose = Get-OptionalPropertyValue -Object $plusSplashscreen -Name 'autoclose'
  if ($null -ne $plusAutoclose) {
    return [bool]$plusAutoclose
  }

  $appPlusConfig = Get-OptionalPropertyValue -Object $ManifestObject -Name 'app-plus'
  $appPlusSplashscreen = Get-OptionalPropertyValue -Object $appPlusConfig -Name 'splashscreen'
  $appPlusAutoclose = Get-OptionalPropertyValue -Object $appPlusSplashscreen -Name 'autoclose'
  if ($null -ne $appPlusAutoclose) {
    return [bool]$appPlusAutoclose
  }

  return $false
}

function Resolve-DesiredRuntimeSplashWaiting {
  param([psobject]$ManifestObject)

  $plusConfig = Get-OptionalPropertyValue -Object $ManifestObject -Name 'plus'
  $plusSplashscreen = Get-OptionalPropertyValue -Object $plusConfig -Name 'splashscreen'
  $plusWaiting = Get-OptionalPropertyValue -Object $plusSplashscreen -Name 'waiting'
  if ($null -ne $plusWaiting) {
    return [bool]$plusWaiting
  }

  $appPlusConfig = Get-OptionalPropertyValue -Object $ManifestObject -Name 'app-plus'
  $appPlusSplashscreen = Get-OptionalPropertyValue -Object $appPlusConfig -Name 'splashscreen'
  $appPlusWaiting = Get-OptionalPropertyValue -Object $appPlusSplashscreen -Name 'waiting'
  if ($null -ne $appPlusWaiting) {
    return [bool]$appPlusWaiting
  }

  return $false
}

function Read-ApkBundleEntryText {
  param(
    [string]$ApkPath,
    [string]$EntryPattern
  )

  Add-Type -AssemblyName System.IO.Compression
  Add-Type -AssemblyName System.IO.Compression.FileSystem

  $zip = [System.IO.Compression.ZipFile]::OpenRead($ApkPath)
  try {
    $entry = $zip.Entries |
      Where-Object { $_.FullName -like $EntryPattern } |
      Select-Object -First 1

    if ($null -eq $entry) {
      Fail "bundle entry was not found in APK: $EntryPattern"
    }

    $reader = New-Object System.IO.StreamReader($entry.Open())
    try {
      return $reader.ReadToEnd()
    }
    finally {
      $reader.Dispose()
    }
  }
  finally {
    $zip.Dispose()
  }
}

function Assert-ApkContainsEntry {
  param(
    [string]$ApkPath,
    [string]$EntryPath
  )

  Add-Type -AssemblyName System.IO.Compression
  Add-Type -AssemblyName System.IO.Compression.FileSystem

  $zip = [System.IO.Compression.ZipFile]::OpenRead($ApkPath)
  try {
    $entry = $zip.Entries |
      Where-Object { $_.FullName -eq $EntryPath } |
      Select-Object -First 1

    if ($null -eq $entry) {
      Fail "APK missing required entry: $EntryPath"
    }

    if ($entry.Length -le 0) {
      Fail "APK entry is empty: $EntryPath"
    }

    Write-Log ("verified APK entry: {0} ({1} bytes)" -f $EntryPath, $entry.Length)
  }
  finally {
    $zip.Dispose()
  }
}

function Assert-ReleaseApiBundle {
  param([string]$ApkPath)

  $bundleScript = Read-ApkBundleEntryText -ApkPath $ApkPath -EntryPattern 'assets/apps/*/www/app-service.js'

  if ($bundleScript -notmatch 'api\.hooppupil\.me') {
    Fail "repacked APK missing expected production API domain: $ApkPath"
  }

  if ($bundleScript -match 'hoopupill') {
    Fail "repacked APK still contains typo domain hoopupill: $ApkPath"
  }

  if ($bundleScript -match '47\.97\.253\.79') {
    Fail "repacked APK still contains deprecated direct IP: $ApkPath"
  }

  Write-Log "verified release API domain inside APK bundle"
}

function Read-ApkVersionInfo {
  param(
    [string]$ApkPath,
    [string]$JavaPath,
    [string]$ApktoolJar
  )

  $tempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("ballshow-apkmeta-" + [Guid]::NewGuid().ToString('N'))
  try {
    $output = & $JavaPath -jar $ApktoolJar d -f $ApkPath -o $tempDir 2>&1
    if ($LASTEXITCODE -ne 0) {
      $outputText = ($output | ForEach-Object { $_.ToString() }) -join "`n"
      Fail ("failed to inspect apk version metadata: {0}`n{1}" -f $ApkPath, $outputText)
    }

    $apktoolYmlPath = Join-Path $tempDir 'apktool.yml'
    if (-not (Test-Path -LiteralPath $apktoolYmlPath)) {
      Fail "apktool.yml was not generated while inspecting APK: $ApkPath"
    }

    $apktoolYml = Get-Content -LiteralPath $apktoolYmlPath -Raw -Encoding UTF8
    $versionCodeMatch = [regex]::Match($apktoolYml, 'versionCode:\s*(.+)')
    $versionNameMatch = [regex]::Match($apktoolYml, 'versionName:\s*(.+)')

    $versionCode = if ($versionCodeMatch.Success) { $versionCodeMatch.Groups[1].Value.Trim() } else { '' }
    $versionName = if ($versionNameMatch.Success) { $versionNameMatch.Groups[1].Value.Trim() } else { '' }

    return [pscustomobject]@{
      VersionCode = $versionCode
      VersionName = $versionName
    }
  }
  finally {
    if (Test-Path -LiteralPath $tempDir) {
      try {
        Remove-Item -LiteralPath $tempDir -Recurse -Force -ErrorAction Stop
      }
      catch {
        Write-Log "WARNING: failed to clean temp apk metadata dir: $tempDir"
      }
    }
  }
}

function Assert-TemplateApkVersionMatchesManifest {
  param(
    [string]$TemplateApk,
    [psobject]$ManifestObject,
    [string]$JavaPath,
    [string]$ApktoolJar
  )

  $expectedVersionName = [string]$ManifestObject.versionName
  if ([string]::IsNullOrWhiteSpace($expectedVersionName) -and $null -ne $ManifestObject.version) {
    $expectedVersionName = [string]$ManifestObject.version.name
  }

  $expectedVersionCode = [string]$ManifestObject.versionCode
  if ([string]::IsNullOrWhiteSpace($expectedVersionCode) -and $null -ne $ManifestObject.version) {
    $expectedVersionCode = [string]$ManifestObject.version.code
  }

  $templateVersion = Read-ApkVersionInfo -ApkPath $TemplateApk -JavaPath $JavaPath -ApktoolJar $ApktoolJar
  Write-Log ("template apk native version: {0} ({1})" -f $templateVersion.VersionName, $templateVersion.VersionCode)

  if ($templateVersion.VersionName -ne $expectedVersionName -or $templateVersion.VersionCode -ne $expectedVersionCode) {
    if ($AllowStaleTemplateApk) {
      Write-Log ("WARNING: template APK native version is {0} ({1}), but manifest expects {2} ({3}). Local repack will keep the template native metadata." -f $templateVersion.VersionName, $templateVersion.VersionCode, $expectedVersionName, $expectedVersionCode)
      Write-Log 'WARNING: BALLSHOW_ALLOW_STALE_TEMPLATE_APK is enabled. Only use this for pure JS/renderjs/static-asset changes that do not require a new native shell.'
      return
    }

    Fail ("template APK native version is {0} ({1}), but manifest expects {2} ({3}). Local repack cannot update native version metadata, so you must generate a fresh cloud-build APK shell first." -f $templateVersion.VersionName, $templateVersion.VersionCode, $expectedVersionName, $expectedVersionCode)
  }
}

function Assert-TemplateApkFreshEnough {
  param(
    [string]$TemplateApk,
    [string[]]$ReferencePaths
  )

  $templateItem = Get-Item -LiteralPath $TemplateApk
  $referenceItems = @()

  foreach ($referencePath in $ReferencePaths) {
    if ([string]::IsNullOrWhiteSpace($referencePath)) {
      continue
    }

    if (-not (Test-Path -LiteralPath $referencePath)) {
      continue
    }

    $referenceItems += Get-Item -LiteralPath $referencePath
  }

  if ($referenceItems.Count -eq 0) {
    return
  }

  $latestReference = $referenceItems |
    Sort-Object LastWriteTimeUtc -Descending |
    Select-Object -First 1

  if ($templateItem.LastWriteTimeUtc -lt $latestReference.LastWriteTimeUtc) {
    $message = "template APK is older than {0}. Template shell time: {1:u}; latest reference time: {2:u}. Please run a fresh cloud build before repack so native modules and runtime config stay in sync." -f $latestReference.FullName, $templateItem.LastWriteTimeUtc, $latestReference.LastWriteTimeUtc
    if ($AllowStaleTemplateApk) {
      Write-Log ("WARNING: {0}" -f $message)
      Write-Log 'WARNING: BALLSHOW_ALLOW_STALE_TEMPLATE_APK is enabled. Only use this for pure JS/renderjs/static-asset changes that do not require a new native shell.'
      return
    }

    Fail $message
  }
}

function Warn-DebugSignedCacheApks {
  param(
    [string]$CacheDir,
    [string]$JavaPath,
    [string]$ApksignerJar
  )

  if (-not (Test-Path -LiteralPath $CacheDir)) {
    return
  }

  $debugSignedApks = @()
  $cacheApks = Get-ChildItem -LiteralPath $CacheDir -Filter '*.apk' -File

  foreach ($cacheApk in $cacheApks) {
    $verifyOutput = & $JavaPath -jar $ApksignerJar verify --print-certs $cacheApk.FullName 2>&1
    if ($LASTEXITCODE -ne 0) {
      continue
    }

    $verifyText = ($verifyOutput | ForEach-Object { $_.ToString() }) -join "`n"
    if ($verifyText -match 'Signer #1 certificate DN: CN=Android Debug') {
      $debugSignedApks += $cacheApk.FullName
    }
  }

  if ($debugSignedApks.Count -eq 0) {
    return
  }

  Write-Log 'WARNING: debug-signed cache APK(s) detected under dist/cache/apk. They must never be distributed.'
  foreach ($debugSignedApk in $debugSignedApks) {
    Write-Log "WARNING: debug cache apk: $debugSignedApk"
  }
  Write-Log 'WARNING: if any device has installed one of the debug-signed cache APKs, uninstall it before installing the official release APK.'
}

function Write-ApkArtifactSummary {
  param(
    [string]$ApkPath,
    [psobject]$ManifestObject,
    [psobject]$VersionInfo
  )

  $stream = [System.IO.File]::OpenRead($ApkPath)
  try {
    $sha256 = [System.Security.Cryptography.SHA256]::Create()
    try {
      $hashBytes = $sha256.ComputeHash($stream)
    }
    finally {
      $sha256.Dispose()
    }
  }
  finally {
    $stream.Dispose()
  }

  $hash = ([System.BitConverter]::ToString($hashBytes)).Replace('-', '')
  $packageName = ''
  if ($null -ne $ManifestObject.plus -and $null -ne $ManifestObject.plus.distribute -and $null -ne $ManifestObject.plus.distribute.android) {
    $packageName = [string]$ManifestObject.plus.distribute.android.packagename
  }

  $versionName = [string]$VersionInfo.VersionName
  $versionCode = [string]$VersionInfo.VersionCode

  if (-not [string]::IsNullOrWhiteSpace($packageName)) {
    Write-Log "final apk package: $packageName"
  }

  if (-not [string]::IsNullOrWhiteSpace($versionName) -or -not [string]::IsNullOrWhiteSpace($versionCode)) {
    Write-Log "final apk version: $versionName ($versionCode)"
  }

  Write-Log "final apk sha256: $hash"
}

Write-Log ("start at {0}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'))
if ($AllowStaleTemplateApk) {
  Write-Log 'WARNING: BALLSHOW_ALLOW_STALE_TEMPLATE_APK=1, template freshness check will warn instead of fail.'
}
if ($AllowCustomBaseTemplateApk) {
  Write-Log 'WARNING: BALLSHOW_ALLOW_CUSTOM_BASE_TEMPLATE_APK=1, custom-base / android_debug*.apk are allowed as repack template. Do NOT use this for distributable releases.'
}

$manifestPath = Join-Path $RootDir 'manifest.json'
$srcManifestPath = Join-Path $RootDir 'src\manifest.json'
$manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
$appId = [string]$manifest.appid
$signing = Resolve-AndroidSigningConfig -ManifestObject $manifest
$desiredRuntimeSplashAutoclose = Resolve-DesiredRuntimeSplashAutoclose -ManifestObject $manifest
$desiredRuntimeSplashWaiting = Resolve-DesiredRuntimeSplashWaiting -ManifestObject $manifest

$cloudBuildDir = Join-Path $RootDir 'dist\cloud-build'
$releaseApkDir = Join-Path $RootDir 'dist\release\apk'
$cacheApkDir = Join-Path $RootDir 'dist\cache\apk'
$resolvedSourceApk = if ([string]::IsNullOrWhiteSpace($SourceApk)) {
  Resolve-LatestTemplateApk -CandidateDirs @($releaseApkDir, $cloudBuildDir)
} else {
  Resolve-FirstExistingPath -Candidates @($SourceApk)
}

if ([string]::IsNullOrWhiteSpace($resolvedSourceApk)) {
  Fail 'No APK shell was found in dist/release/apk or dist/cloud-build'
}

if (-not $AllowCustomBaseTemplateApk -and (Test-IsCustomBaseTemplateApk -ApkPath $resolvedSourceApk)) {
  Fail ("refuse to use custom-base / debug APK as production template: {0}. This APK looks like an HBuilderX custom debug base (android_debug*.apk or under dist/debug or dist/cache/apk). Generate a fresh release shell with BALLSHOW_APP_CUSTOM_BASE=false, or set BALLSHOW_ALLOW_CUSTOM_BASE_TEMPLATE_APK=1 only for local debugging." -f $resolvedSourceApk)
}

$resolvedWgtDir = Resolve-BundleDir -RootDir $RootDir -AppId $appId -ExplicitDir $WgtDir

if ([string]::IsNullOrWhiteSpace($resolvedWgtDir)) {
  Fail 'No app bundle was found'
}

$resolvedOutputDir = if ([string]::IsNullOrWhiteSpace($OutputDir)) {
  Join-Path $RootDir 'dist\local-build'
} else {
  $OutputDir
}

New-Item -ItemType Directory -Force -Path $resolvedOutputDir | Out-Null

$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$snapshotRoot = Join-Path $resolvedOutputDir '_snapshots'
$stagedBundleDir = $null
$unsignedApk = Join-Path $resolvedOutputDir ("{0}_{1}_unsigned.apk" -f $appId, $timestamp)
$alignedApk = Join-Path $resolvedOutputDir ("{0}_{1}_aligned.apk" -f $appId, $timestamp)
$finalApk = Join-Path $resolvedOutputDir ("{0}_{1}_local.apk" -f $appId, $timestamp)

$keystorePath = Resolve-FirstExistingPath -Candidates @(
  (Join-Path $RootDir ([string]$signing.keystore)),
  ([string]$signing.keystore)
)

if ([string]::IsNullOrWhiteSpace($keystorePath)) {
  Fail 'Signing keystore was not found'
}

$zipalignPath = Resolve-FirstExistingPath -Candidates @(
  'D:\HBuilderX\plugins\app-safe-pack\zipalign\zipalign.exe',
  'E:\HBuilderX\plugins\app-safe-pack\zipalign\zipalign.exe'
)

$apksignerJar = Resolve-FirstExistingPath -Candidates @(
  'D:\HBuilderX\plugins\app-safe-pack\apksigner.jar',
  'E:\HBuilderX\plugins\app-safe-pack\apksigner.jar'
)
$apktoolJar = Resolve-FirstExistingPath -Candidates @(
  'D:\HBuilderX\plugins\app-safe-pack\apktool.jar',
  'E:\HBuilderX\plugins\app-safe-pack\apktool.jar'
)

$javaPath = Resolve-FirstExistingPath -Candidates @(
  ((Get-Command java.exe -ErrorAction SilentlyContinue).Source),
  ((Get-Command java -ErrorAction SilentlyContinue).Source)
)
$jarPath = if ([string]::IsNullOrWhiteSpace($javaPath)) {
  Resolve-FirstExistingPath -Candidates @(
    ((Get-Command jar.exe -ErrorAction SilentlyContinue).Source),
    ((Get-Command jar -ErrorAction SilentlyContinue).Source)
  )
} else {
  Resolve-FirstExistingPath -Candidates @(
    (Join-Path (Split-Path -Parent $javaPath) 'jar.exe'),
    (Join-Path (Split-Path -Parent $javaPath) 'jar'),
    ((Get-Command jar.exe -ErrorAction SilentlyContinue).Source),
    ((Get-Command jar -ErrorAction SilentlyContinue).Source)
  )
}

if ([string]::IsNullOrWhiteSpace($zipalignPath)) {
  Fail 'zipalign.exe was not found'
}

if ([string]::IsNullOrWhiteSpace($apksignerJar)) {
  Fail 'apksigner.jar was not found'
}

if ([string]::IsNullOrWhiteSpace($apktoolJar)) {
  Fail 'apktool.jar was not found'
}

if ([string]::IsNullOrWhiteSpace($javaPath)) {
  Fail 'java was not found'
}

if ([string]::IsNullOrWhiteSpace($jarPath)) {
  Fail 'jar was not found'
}

Write-Log "template apk: $resolvedSourceApk"
Write-Log "bundle dir: $resolvedWgtDir"
Write-Log "keystore: $keystorePath"
Write-Log ("target manifest version: {0} ({1})" -f ([string]$manifest.versionName), ([string]$manifest.versionCode))
Write-Log ("target runtime splash autoclose: {0}" -f $desiredRuntimeSplashAutoclose)
Write-Log ("target runtime splash waiting: {0}" -f $desiredRuntimeSplashWaiting)

Warn-DebugSignedCacheApks -CacheDir $cacheApkDir -JavaPath $javaPath -ApksignerJar $apksignerJar
Assert-TemplateApkVersionMatchesManifest -TemplateApk $resolvedSourceApk -ManifestObject $manifest -JavaPath $javaPath -ApktoolJar $apktoolJar
Assert-TemplateApkFreshEnough -TemplateApk $resolvedSourceApk -ReferencePaths @($manifestPath, $srcManifestPath)
Assert-BundleContainsPoseModel -BundleDir $resolvedWgtDir

New-Item -ItemType Directory -Force -Path $snapshotRoot | Out-Null
$stagedBundleDir = New-BundleSnapshot -SourceDir $resolvedWgtDir -SnapshotRoot $snapshotRoot
Write-Log "bundle snapshot: $stagedBundleDir"
Assert-BundleContainsPoseModel -BundleDir $stagedBundleDir

Update-ApkWithWgt -TemplateApk $resolvedSourceApk -WgtRoot $stagedBundleDir -TargetApk $unsignedApk -AppId $appId -JarPath $jarPath -DesiredRuntimeSplashAutoclose $desiredRuntimeSplashAutoclose -DesiredRuntimeSplashWaiting $desiredRuntimeSplashWaiting
Write-Log "updated bundle written to: $unsignedApk"

Invoke-ExternalCommand -FilePath $zipalignPath -Arguments @('-f', '-p', '4', $unsignedApk, $alignedApk)
Invoke-ExternalCommand -FilePath $javaPath -Arguments @(
  '-jar',
  $apksignerJar,
  'sign',
  '--ks',
  $keystorePath,
  '--ks-key-alias',
  ([string]$signing.aliasname),
  '--ks-pass',
  ("pass:{0}" -f [string]$signing.password),
  '--key-pass',
  ("pass:{0}" -f [string]$signing.password),
  '--out',
  $finalApk,
  $alignedApk
)
Invoke-ExternalCommand -FilePath $zipalignPath -Arguments @('-c', '-v', '4', $finalApk)
Invoke-ExternalCommand -FilePath $javaPath -Arguments @(
  '-jar',
  $apksignerJar,
  'verify',
  '--verbose',
  '--print-certs',
  $finalApk
)
Assert-ApkContainsEntry -ApkPath $finalApk -EntryPath ($PoseModelApkEntryPathTemplate -f $appId)
Assert-ReleaseApiBundle -ApkPath $finalApk
$finalApkVersion = Read-ApkVersionInfo -ApkPath $finalApk -JavaPath $javaPath -ApktoolJar $apktoolJar
Write-ApkArtifactSummary -ApkPath $finalApk -ManifestObject $manifest -VersionInfo $finalApkVersion

Write-Log "local repacked APK ready: $finalApk"
exit 0
