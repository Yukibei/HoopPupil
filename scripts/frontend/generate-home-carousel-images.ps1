param(
    [string]$OutputDir
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

$Width = 1300
$Height = 704

function New-Text([int[]]$CodePoints) {
    return -join ($CodePoints | ForEach-Object { [char]$_ })
}

function Get-AssetNames {
    return @{
        CarouselDir = New-Text @(0x8F6E, 0x64AD, 0x56FE, 0x56FE, 0x7247)
        Scout = 'ai' + (New-Text @(0x7403, 0x63A2, 0x62A5, 0x544A)) + '.jpg'
        Video = 'ai' + (New-Text @(0x89C6, 0x9891, 0x5206, 0x6790)) + '.jpg'
        Reid = 'REID.jpg'
        News = (New-Text @(0x8D5B, 0x4E8B, 0x8D44, 0x8BAF)) + '.jpg'
        Community = (New-Text @(0x793E, 0x533A, 0x4E92, 0x52A8)) + '.jpg'
    }
}

function New-Color([int]$Alpha, [string]$Hex) {
    $value = $Hex.TrimStart('#')
    return [System.Drawing.Color]::FromArgb(
        $Alpha,
        [Convert]::ToInt32($value.Substring(0, 2), 16),
        [Convert]::ToInt32($value.Substring(2, 2), 16),
        [Convert]::ToInt32($value.Substring(4, 2), 16)
    )
}

function New-Canvas {
    $bitmap = [System.Drawing.Bitmap]::new($Width, $Height)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    return @{
        Bitmap = $bitmap
        Graphics = $graphics
    }
}

function Save-Jpeg([System.Drawing.Bitmap]$Bitmap, [string]$Path) {
    $encoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
    $parameters = [System.Drawing.Imaging.EncoderParameters]::new(1)
    $parameters.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, [int64]92)
    $Bitmap.Save($Path, $encoder, $parameters)
    $parameters.Dispose()
}

function Draw-Panel([System.Drawing.Graphics]$Graphics, [float]$X, [float]$Y, [float]$W, [float]$H, [int]$FillAlpha = 118, [int]$BorderAlpha = 62) {
    $fillBrush = [System.Drawing.SolidBrush]::new((New-Color $FillAlpha '17191c'))
    $borderPen = [System.Drawing.Pen]::new((New-Color $BorderAlpha 'edf2f7'), 1.5)
    $Graphics.FillRectangle($fillBrush, $X, $Y, $W, $H)
    $Graphics.DrawRectangle($borderPen, $X, $Y, $W, $H)
    $fillBrush.Dispose()
    $borderPen.Dispose()
}

function Draw-Bars([System.Drawing.Graphics]$Graphics, [float]$X, [float]$Y, [float[]]$Widths, [float]$HeightValue = 8, [float]$Gap = 18, [int]$Alpha = 168) {
    $brush = [System.Drawing.SolidBrush]::new((New-Color $Alpha 'd8dde2'))
    for ($i = 0; $i -lt $Widths.Count; $i++) {
        $Graphics.FillRectangle($brush, $X, $Y + ($i * $Gap), $Widths[$i], $HeightValue)
    }
    $brush.Dispose()
}

function Draw-Backdrop([System.Drawing.Graphics]$Graphics, [string]$LeftHex, [string]$RightHex) {
    $rect = [System.Drawing.Rectangle]::new(0, 0, $Width, $Height)
    $bgBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new($rect, (New-Color 255 $LeftHex), (New-Color 255 $RightHex), 0)
    $Graphics.FillRectangle($bgBrush, $rect)
    $bgBrush.Dispose()

    $glowBrush = [System.Drawing.SolidBrush]::new((New-Color 28 'f8fafc'))
    $shadowBrush = [System.Drawing.SolidBrush]::new((New-Color 18 'c9d2db'))
    $Graphics.FillEllipse($shadowBrush, 680, -140, 760, 760)
    $Graphics.FillEllipse($glowBrush, 900, 40, 220, 220)
    $Graphics.FillEllipse($glowBrush, 760, 430, 140, 140)
    $glowBrush.Dispose()
    $shadowBrush.Dispose()

    $gridPen = [System.Drawing.Pen]::new((New-Color 16 'ffffff'), 1)
    for ($x = 544; $x -le 1216; $x += 84) {
        $Graphics.DrawLine($gridPen, $x, 72, $x, 632)
    }
    for ($y = 112; $y -le 624; $y += 96) {
        $Graphics.DrawLine($gridPen, 500, $y, 1230, $y)
    }
    for ($i = 0; $i -lt 5; $i++) {
        $Graphics.DrawLine($gridPen, 420 + ($i * 88), 620, 700 + ($i * 112), 84)
    }
    $gridPen.Dispose()

    $fadeBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
        [System.Drawing.Rectangle]::new(0, 0, 540, $Height),
        (New-Color 196 '040506'),
        (New-Color 16 '040506'),
        0
    )
    $Graphics.FillRectangle($fadeBrush, 0, 0, 540, $Height)
    $fadeBrush.Dispose()
}

function Draw-ScoutReport([System.Drawing.Graphics]$Graphics) {
    Draw-Panel $Graphics 748 108 420 440
    Draw-Bars $Graphics 790 156 @(250, 170, 226, 142, 190, 236)
    Draw-Panel $Graphics 788 322 154 102 90 48
    Draw-Panel $Graphics 962 322 164 102 90 48
    Draw-Bars $Graphics 810 348 @(78, 104, 86) 7 16 150
    Draw-Bars $Graphics 984 348 @(92, 120, 74) 7 16 150

    $ringPen = [System.Drawing.Pen]::new((New-Color 104 'e2e8f0'), 2)
    $axisPen = [System.Drawing.Pen]::new((New-Color 44 'e2e8f0'), 1)
    foreach ($size in @(172, 124, 76)) {
        $Graphics.DrawEllipse($ringPen, 532 + ((172 - $size) / 2), 170 + ((172 - $size) / 2), $size, $size)
    }
    $Graphics.DrawLine($axisPen, 618, 168, 618, 342)
    $Graphics.DrawLine($axisPen, 532, 256, 704, 256)
    $Graphics.DrawLine($axisPen, 556, 194, 680, 318)
    $Graphics.DrawLine($axisPen, 680, 194, 556, 318)

    $polyPen = [System.Drawing.Pen]::new((New-Color 164 'ffffff'), 2)
    $points = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new(618, 186),
        [System.Drawing.PointF]::new(680, 224),
        [System.Drawing.PointF]::new(654, 308),
        [System.Drawing.PointF]::new(576, 300),
        [System.Drawing.PointF]::new(560, 228)
    )
    $Graphics.DrawPolygon($polyPen, $points)
    $ringPen.Dispose()
    $axisPen.Dispose()
    $polyPen.Dispose()

    Draw-Panel $Graphics 530 394 182 130 84 44
    Draw-Bars $Graphics 554 428 @(102, 134, 84, 122) 7 16 150
}

function Draw-VideoAnalysis([System.Drawing.Graphics]$Graphics) {
    Draw-Panel $Graphics 640 118 504 296 106 62

    $framePen = [System.Drawing.Pen]::new((New-Color 172 'ffffff'), 2)
    $Graphics.DrawRectangle($framePen, 694, 164, 176, 118)
    $Graphics.DrawRectangle($framePen, 902, 154, 170, 142)
    $Graphics.DrawLine($framePen, 640, 438, 1130, 438)
    $Graphics.DrawLine($framePen, 640, 472, 1130, 472)
    $Graphics.DrawLine($framePen, 640, 506, 1130, 506)
    $framePen.Dispose()

    $playBrush = [System.Drawing.SolidBrush]::new((New-Color 210 'f8fafc'))
    $playTriangle = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new(836, 250),
        [System.Drawing.PointF]::new(836, 322),
        [System.Drawing.PointF]::new(900, 286)
    )
    $Graphics.FillPolygon($playBrush, $playTriangle)
    $playBrush.Dispose()

    $timelineBrush = [System.Drawing.SolidBrush]::new((New-Color 164 'd7dde4'))
    $Graphics.FillRectangle($timelineBrush, 672, 542, 372, 8)
    $Graphics.FillRectangle($timelineBrush, 672, 580, 92, 56)
    $Graphics.FillRectangle($timelineBrush, 790, 580, 92, 56)
    $Graphics.FillRectangle($timelineBrush, 908, 580, 92, 56)
    $Graphics.FillRectangle($timelineBrush, 1026, 580, 92, 56)
    $timelineBrush.Dispose()

    $markerBrush = [System.Drawing.SolidBrush]::new((New-Color 228 'ffffff'))
    $Graphics.FillEllipse($markerBrush, 948, 534, 24, 24)
    $markerBrush.Dispose()
}

function Draw-Reid([System.Drawing.Graphics]$Graphics) {
    foreach ($x in @(662, 844, 1026)) {
        Draw-Panel $Graphics $x 130 126 250 104 56
        $shapePen = [System.Drawing.Pen]::new((New-Color 188 'f5f7fa'), 2)
        $Graphics.DrawEllipse($shapePen, $x + 36, 170, 54, 54)
        $Graphics.DrawArc($shapePen, $x + 18, 222, 92, 86, 200, 140)
        $Graphics.DrawLine($shapePen, $x + 63, 226, $x + 63, 316)
        $shapePen.Dispose()
        Draw-Bars $Graphics ($x + 18) 334 @(72, 94, 64) 7 16 140
    }

    $linkPen = [System.Drawing.Pen]::new((New-Color 144 'ffffff'), 2)
    $Graphics.DrawLine($linkPen, 788, 256, 844, 256)
    $Graphics.DrawLine($linkPen, 970, 256, 1026, 256)
    $Graphics.DrawLine($linkPen, 788, 406, 844, 406)
    $Graphics.DrawLine($linkPen, 970, 406, 1026, 406)
    $linkPen.Dispose()

    Draw-Panel $Graphics 824 464 166 108 112 64
    Draw-Bars $Graphics 850 494 @(108, 82, 124) 7 16 160
}

function Draw-News([System.Drawing.Graphics]$Graphics) {
    Draw-Panel $Graphics 628 112 214 468
    Draw-Panel $Graphics 870 112 298 214
    Draw-Panel $Graphics 870 354 298 226
    Draw-Bars $Graphics 658 154 @(128, 108, 140, 116, 132, 92, 146, 104, 88) 7 18 150
    Draw-Bars $Graphics 904 156 @(198, 224, 162, 186) 9 22 164
    Draw-Bars $Graphics 904 394 @(210, 180, 198, 156, 222) 9 22 164

    $pulsePen = [System.Drawing.Pen]::new((New-Color 152 'ffffff'), 2)
    foreach ($size in @(156, 108, 60)) {
        $Graphics.DrawEllipse($pulsePen, 1086 + ((156 - $size) / 2), 180 + ((156 - $size) / 2), $size, $size)
    }
    $Graphics.DrawLine($pulsePen, 814, 520, 1140, 520)
    $Graphics.DrawLine($pulsePen, 1094, 468, 1140, 520)
    $Graphics.DrawLine($pulsePen, 1094, 572, 1140, 520)
    $pulsePen.Dispose()
}

function Draw-Community([System.Drawing.Graphics]$Graphics) {
    Draw-Panel $Graphics 642 140 236 134 112 62
    Draw-Panel $Graphics 914 108 210 120 96 56
    Draw-Panel $Graphics 842 314 264 146 112 62
    Draw-Panel $Graphics 646 478 198 102 96 56
    Draw-Bars $Graphics 680 182 @(128, 168, 116) 8 18 152
    Draw-Bars $Graphics 944 144 @(120, 154, 98) 8 18 144
    Draw-Bars $Graphics 880 358 @(168, 194, 142, 118) 8 18 156
    Draw-Bars $Graphics 678 512 @(112, 148) 8 18 150

    $nodeBrush = [System.Drawing.SolidBrush]::new((New-Color 224 'f8fafc'))
    foreach ($node in @(@(624, 244), @(874, 206), @(1128, 242), @(820, 508), @(1044, 506), @(942, 610))) {
        $Graphics.FillEllipse($nodeBrush, $node[0], $node[1], 22, 22)
    }
    $nodeBrush.Dispose()

    $linkPen = [System.Drawing.Pen]::new((New-Color 120 'ffffff'), 2)
    $Graphics.DrawLine($linkPen, 646, 256, 874, 218)
    $Graphics.DrawLine($linkPen, 896, 218, 1128, 254)
    $Graphics.DrawLine($linkPen, 854, 476, 832, 520)
    $Graphics.DrawLine($linkPen, 1034, 476, 1056, 518)
    $Graphics.DrawLine($linkPen, 954, 474, 954, 610)
    $linkPen.Dispose()
}

$assetNames = Get-AssetNames
if (-not $OutputDir) {
    $publicDir = (Resolve-Path (Join-Path $PSScriptRoot '..\..\ballshow-front\BallShow\public')).Path
    $OutputDir = [System.IO.Path]::Combine($publicDir, $assetNames.CarouselDir)
}

$slides = @(
    @{ Name = $assetNames.Scout; Left = '060708'; Right = '191d22'; Drawer = 'Draw-ScoutReport' },
    @{ Name = $assetNames.Video; Left = '050607'; Right = '181c20'; Drawer = 'Draw-VideoAnalysis' },
    @{ Name = $assetNames.Reid; Left = '050607'; Right = '1a1d20'; Drawer = 'Draw-Reid' },
    @{ Name = $assetNames.News; Left = '060708'; Right = '1b1e23'; Drawer = 'Draw-News' },
    @{ Name = $assetNames.Community; Left = '060708'; Right = '171b1f'; Drawer = 'Draw-Community' }
)

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

foreach ($slide in $slides) {
    $canvas = New-Canvas
    try {
        Draw-Backdrop $canvas.Graphics $slide.Left $slide.Right
        & $slide.Drawer $canvas.Graphics
        Save-Jpeg $canvas.Bitmap (Join-Path $OutputDir $slide.Name)
    } finally {
        $canvas.Graphics.Dispose()
        $canvas.Bitmap.Dispose()
    }
}

Get-ChildItem -File $OutputDir | Where-Object Name -in $slides.Name | ForEach-Object {
    $image = [System.Drawing.Image]::FromFile($_.FullName)
    try {
        [PSCustomObject]@{
            Name = $_.Name
            Width = $image.Width
            Height = $image.Height
            Length = $_.Length
        }
    } finally {
        $image.Dispose()
    }
} | Sort-Object Name | Format-Table -AutoSize
