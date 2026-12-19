param(
    [string]$FeedUrl = "http://127.0.0.1:8000/news/feed?limit=50",
    [string]$MySqlExe = "D:\MySQL\MySQL Server 8.0\bin\mysql.exe",
    [string]$Database = "ballshow",
    [string]$DbUser = "root",
    [string]$DbPassword = "root"
)

function Escape-SqlLiteral {
    param([AllowNull()][string]$Value)
    if ($null -eq $Value) {
        return ""
    }
    return $Value.Replace('\', '\\').Replace("'", "''")
}

function Convert-ToSqlDateTime {
    param([AllowNull()][string]$Value)
    if ([string]::IsNullOrWhiteSpace($Value)) {
        return $null
    }

    try {
        return [DateTimeOffset]::Parse($Value).ToLocalTime().ToString('yyyy-MM-dd HH:mm:ss')
    }
    catch {
    }

    $normalized = $Value.Trim().Replace('T', ' ')
    if ($normalized.Length -ge 19) {
        return $normalized.Substring(0, 19)
    }
    return $normalized
}

$feed = Invoke-RestMethod -Uri $FeedUrl -UseBasicParsing -TimeoutSec 45
if (-not $feed.items -or $feed.items.Count -eq 0) {
    throw "No news items returned from $FeedUrl"
}

$sqlLines = New-Object System.Collections.Generic.List[string]
$sqlLines.Add("SET NAMES utf8mb4;")
$currentIds = New-Object System.Collections.Generic.List[string]
$currentUrls = New-Object System.Collections.Generic.List[string]

foreach ($item in $feed.items) {
    $externalId = Escape-SqlLiteral([string]$item.id)
    $url = Escape-SqlLiteral([string]$item.url)
    if ([string]::IsNullOrWhiteSpace($externalId) -and [string]::IsNullOrWhiteSpace($url)) {
        continue
    }

    if (-not [string]::IsNullOrWhiteSpace($externalId)) {
        $currentIds.Add($externalId)
    }
    if (-not [string]::IsNullOrWhiteSpace($url)) {
        $currentUrls.Add($url)
    }

    $title = Escape-SqlLiteral([string]$item.title)
    $content = Escape-SqlLiteral([string]$item.content)
    $cover = Escape-SqlLiteral([string]$item.cover_img)
    $source = Escape-SqlLiteral([string]$item.source)
    $publishedTime = Convert-ToSqlDateTime([string]$item.publish_time)
    $publishedSql = if ([string]::IsNullOrWhiteSpace($publishedTime)) {
        "published_time = published_time,"
    }
    else {
        "published_time = '$($publishedTime.Replace("'", "''"))',"
    }

    $whereClauses = @()
    if (-not [string]::IsNullOrWhiteSpace($url)) {
        $whereClauses += "url = '$url'"
    }
    if (-not [string]::IsNullOrWhiteSpace($externalId)) {
        $whereClauses += "external_news_id = '$externalId'"
    }
    if ($whereClauses.Count -eq 0) {
        continue
    }

    $whereSql = $whereClauses -join " OR "
    $sqlLines.Add(@"
UPDATE bball_news
SET title = '$title',
    content = '$content',
    cover_img = '$cover',
    source = '$source',
    $publishedSql
    update_by = 'system',
    update_time = NOW()
WHERE record_source = 'feed'
  AND del_flag = '0'
  AND ($whereSql);
"@)
}

$idMatches = @($currentIds | Sort-Object -Unique | ForEach-Object { "external_news_id = '$($_)'" })
$urlMatches = @($currentUrls | Sort-Object -Unique | ForEach-Object { "url = '$($_)'" })
$matchClauses = @($idMatches + $urlMatches)
if ($matchClauses.Count -gt 0) {
    $keepSql = $matchClauses -join " OR "
    $sqlLines.Add(@"
UPDATE bball_news
SET del_flag = '2',
    update_by = 'system',
    update_time = NOW()
WHERE record_source = 'feed'
  AND del_flag = '0'
  AND published_time IS NULL
  AND NOT ($keepSql);
"@)
}

$sqlFile = Join-Path $env:TEMP ("sync_news_feed_cache_{0}.sql" -f ([guid]::NewGuid().ToString("N")))
Set-Content -Path $sqlFile -Value ($sqlLines -join [Environment]::NewLine) -Encoding UTF8

try {
    & $MySqlExe "--default-character-set=utf8mb4" "-u$DbUser" "-p$DbPassword" $Database -e "source $sqlFile"
    & $MySqlExe "--default-character-set=utf8mb4" "-u$DbUser" "-p$DbPassword" $Database -e "SELECT news_id,title,LEFT(content,120) AS content_preview,source,published_time,del_flag FROM bball_news WHERE record_source='feed' ORDER BY ifnull(published_time, create_time) DESC LIMIT 12;"
}
finally {
    Remove-Item -LiteralPath $sqlFile -ErrorAction SilentlyContinue
}
