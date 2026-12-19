# 球场图片重命名脚本 - 在 public/court 目录下执行
$courtDir = $PSScriptRoot

# 第一批：VCG 原图 -> court-01~06（已执行过可跳过）
$batch1 = @(
    @{ Old = 'VCG211383890704.webp'; New = 'court-01-indoor-blue.webp' },
    @{ Old = 'VCG211383396288.webp'; New = 'court-02-wooden.webp' },
    @{ Old = 'VCG211380208097.webp'; New = 'court-03-shenzhen.webp' },
    @{ Old = 'VCG211368918245.webp'; New = 'court-04-community.webp' },
    @{ Old = 'VCG41N1255132820.webp'; New = 'court-05-outdoor.webp' },
    @{ Old = 'VCG41N520991106.webp'; New = 'court-06-comprehensive.webp' }
)

# 第二批：OIP-C 新图 -> court-07~10
$batch2 = @(
    @{ Old = 'OIP-C.webp'; New = 'court-07-ballshow-urban.webp' },
    @{ Old = 'OIP-C (1).webp'; New = 'court-08-legend-pink.webp' },
    @{ Old = 'OIP-C (2).webp'; New = 'court-09-orange-slam.webp' },
    @{ Old = 'OIP-C (3).webp'; New = 'court-10-multi-hoops.webp' }
)

foreach ($m in ($batch1 + $batch2)) {
    $oldPath = Join-Path $courtDir $m.Old
    if (Test-Path $oldPath) {
        Rename-Item $oldPath $m.New
        Write-Host "Renamed: $($m.Old) -> $($m.New)"
    }
}
