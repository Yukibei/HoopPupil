Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Resolve-Path (Join-Path $scriptDir '..')
$outputDir = Join-Path $rootDir 'unpackage/res/splash/android'
$brandAssetDir = Join-Path $rootDir 'static/brand'
$backgroundPath = Join-Path $rootDir 'static/brand/launch-bg-image2.png'
$logoPath = Join-Path $rootDir 'static/brand/brand-logo-large.png'
$brandName = -join ([char[]](0x667A, 0x77B3, 0x7BEE, 0x9014))
$brandNameEn = 'HOOP PUPIL'

Add-Type -AssemblyName System.Drawing
[System.IO.Directory]::CreateDirectory($outputDir) | Out-Null
[System.IO.Directory]::CreateDirectory($brandAssetDir) | Out-Null

function New-Font {
  param(
    [float]$Size,
    [System.Drawing.FontStyle]$Style
  )

  $fontFamilies = @('Microsoft YaHei UI', 'Microsoft YaHei', 'Arial')
  foreach ($family in $fontFamilies) {
    try {
      return [System.Drawing.Font]::new($family, $Size, $Style, [System.Drawing.GraphicsUnit]::Pixel)
    } catch {
      continue
    }
  }

  return [System.Drawing.SystemFonts]::DefaultFont
}

function Draw-CoverImage {
  param(
    [System.Drawing.Graphics]$Graphics,
    [System.Drawing.Image]$Image,
    [int]$Width,
    [int]$Height
  )

  $sourceRatio = $Image.Width / $Image.Height
  $targetRatio = $Width / $Height

  if ($sourceRatio -gt $targetRatio) {
    $sourceHeight = $Image.Height
    $sourceWidth = [int]($sourceHeight * $targetRatio)
    $sourceX = [int](($Image.Width - $sourceWidth) / 2)
    $sourceY = 0
  } else {
    $sourceWidth = $Image.Width
    $sourceHeight = [int]($sourceWidth / $targetRatio)
    $sourceX = 0
    $sourceY = [int](($Image.Height - $sourceHeight) / 2)
  }

  $sourceRect = [System.Drawing.Rectangle]::new($sourceX, $sourceY, $sourceWidth, $sourceHeight)
  $targetRect = [System.Drawing.Rectangle]::new(0, 0, $Width, $Height)
  $Graphics.DrawImage($Image, $targetRect, $sourceRect, [System.Drawing.GraphicsUnit]::Pixel)
}

function Draw-BrandGroup {
  param(
    [System.Drawing.Graphics]$Graphics,
    [int]$CanvasWidth,
    [int]$CanvasHeight,
    [double]$GroupCenterYRatio,
    [double]$LogoWidthRatio,
    [double]$GapBelowLogoRatio,
    [double]$ChineseFontRatio,
    [double]$EnglishFontRatio
  )

  $logo = $null
  $chineseFont = $null
  $englishFont = $null
  $blueBrush = $null
  $englishBrush = $null
  $format = $null

  try {
    $logo = [System.Drawing.Image]::FromFile($logoPath)
    $logoWidth = [int]($CanvasWidth * $LogoWidthRatio)
    $logoHeight = [int](($logoWidth / $logo.Width) * $logo.Height)
    $groupCenterY = [int]($CanvasHeight * $GroupCenterYRatio)
    $logoX = [int](($CanvasWidth - $logoWidth) / 2)
    $logoY = [int]($groupCenterY - $logoHeight - ($CanvasWidth * $GapBelowLogoRatio))
    $Graphics.DrawImage($logo, $logoX, $logoY, $logoWidth, $logoHeight)

    $chineseFont = New-Font -Size ([float]($CanvasWidth * $ChineseFontRatio)) -Style ([System.Drawing.FontStyle]::Bold)
    $englishFont = New-Font -Size ([float]($CanvasWidth * $EnglishFontRatio)) -Style ([System.Drawing.FontStyle]::Bold)
    $blueBrush = [System.Drawing.SolidBrush]::new([System.Drawing.ColorTranslator]::FromHtml('#274777'))
    $englishBrush = [System.Drawing.SolidBrush]::new([System.Drawing.ColorTranslator]::FromHtml('#6d84f0'))
    $format = [System.Drawing.StringFormat]::new()
    $format.Alignment = [System.Drawing.StringAlignment]::Center
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center

    $nameY = [int]($logoY + $logoHeight + ($CanvasWidth * 0.052))
    $nameRect = [System.Drawing.RectangleF]::new(0, $nameY, $CanvasWidth, [float]($CanvasWidth * 0.075))
    $englishRect = [System.Drawing.RectangleF]::new(0, ($nameY + ($CanvasWidth * 0.074)), $CanvasWidth, [float]($CanvasWidth * 0.045))
    $Graphics.DrawString($brandName, $chineseFont, $blueBrush, $nameRect, $format)
    $Graphics.DrawString($brandNameEn, $englishFont, $englishBrush, $englishRect, $format)
  } finally {
    if ($format) { $format.Dispose() }
    if ($englishBrush) { $englishBrush.Dispose() }
    if ($blueBrush) { $blueBrush.Dispose() }
    if ($englishFont) { $englishFont.Dispose() }
    if ($chineseFont) { $chineseFont.Dispose() }
    if ($logo) { $logo.Dispose() }
  }
}

function New-SplashImage {
  param(
    [string]$Path,
    [int]$Width,
    [int]$Height
  )

  $bitmap = [System.Drawing.Bitmap]::new($Width, $Height)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $background = $null
  $whiteOverlay = $null

  try {
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml('#f5f6f7'))

    if (Test-Path -LiteralPath $backgroundPath) {
      $background = [System.Drawing.Image]::FromFile($backgroundPath)
      Draw-CoverImage -Graphics $graphics -Image $background -Width $Width -Height $Height
    }

    $whiteOverlay = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(42, 255, 255, 255))
    $graphics.FillRectangle($whiteOverlay, 0, 0, $Width, $Height)
    Draw-BrandGroup `
      -Graphics $graphics `
      -CanvasWidth $Width `
      -CanvasHeight $Height `
      -GroupCenterYRatio 0.48 `
      -LogoWidthRatio 0.15 `
      -GapBelowLogoRatio 0.08 `
      -ChineseFontRatio 0.056 `
      -EnglishFontRatio 0.026

    $bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    Write-Output "generated splash: $Path ${Width}x${Height}"
  } finally {
    if ($whiteOverlay) { $whiteOverlay.Dispose() }
    if ($background) { $background.Dispose() }
    $graphics.Dispose()
    $bitmap.Dispose()
  }
}

function New-LaunchBrandBlock {
  param(
    [string]$Path,
    [int]$Width,
    [int]$Height
  )

  $bitmap = [System.Drawing.Bitmap]::new($Width, $Height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $background = $null
  $whiteOverlay = $null

  try {
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml('#f7f9fd'))

    if (Test-Path -LiteralPath $backgroundPath) {
      $background = [System.Drawing.Image]::FromFile($backgroundPath)
      Draw-CoverImage -Graphics $graphics -Image $background -Width $Width -Height $Height
    }

    $whiteOverlay = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(168, 255, 255, 255))
    $graphics.FillRectangle($whiteOverlay, 0, 0, $Width, $Height)

    Draw-BrandGroup `
      -Graphics $graphics `
      -CanvasWidth $Width `
      -CanvasHeight $Height `
      -GroupCenterYRatio 0.5 `
      -LogoWidthRatio 0.28 `
      -GapBelowLogoRatio 0.1 `
      -ChineseFontRatio 0.105 `
      -EnglishFontRatio 0.05

    $bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    Write-Output "generated launch brand block: $Path ${Width}x${Height}"
  } finally {
    if ($whiteOverlay) { $whiteOverlay.Dispose() }
    if ($background) { $background.Dispose() }
    $graphics.Dispose()
    $bitmap.Dispose()
  }
}

$targets = @(
  @{ Name = 'splash-hdpi.png'; Width = 480; Height = 1067 },
  @{ Name = 'splash-xhdpi.png'; Width = 720; Height = 1600 },
  @{ Name = 'splash-xxhdpi.png'; Width = 1080; Height = 2400 },
  @{ Name = 'splash-preview.png'; Width = 1080; Height = 2400 }
)

foreach ($target in $targets) {
  New-SplashImage `
    -Path (Join-Path $outputDir $target.Name) `
    -Width $target.Width `
    -Height $target.Height
}

New-SplashImage `
  -Path (Join-Path $brandAssetDir 'launch-screen-page.png') `
  -Width 1080 `
  -Height 2400

New-LaunchBrandBlock `
  -Path (Join-Path $brandAssetDir 'launch-brand-block.png') `
  -Width 540 `
  -Height 420
