param(
    [Parameter(Mandatory = $true)]
    [string]$WorkingDirectory,

    [Parameter(Mandatory = $true)]
    [string]$JarPath,

    [string]$ReidServiceUrl,

    [string]$LogDirectory,

    [string]$RocketMqNameServer,

    [string]$TradeTimeoutConsumerEnabled,

    [string]$StdoutPath,
    [string]$StderrPath
)

$arguments = @()
if ($LogDirectory) {
    $arguments += "-DLOG_PATH=$LogDirectory"
}
$arguments += @('-jar', $JarPath)
if ($ReidServiceUrl) {
    $arguments += "--ballshow.reid-service-url=$ReidServiceUrl"
    $arguments += "--reid.api.url=$ReidServiceUrl/reid/query"
    $arguments += "--pose.api.url=$ReidServiceUrl/pose"
}
if ($RocketMqNameServer) {
    $arguments += "--rocketmq.name-server=$RocketMqNameServer"
}
if ($TradeTimeoutConsumerEnabled) {
    $arguments += "--trade.timeout.consumer-enabled=$TradeTimeoutConsumerEnabled"
}
$processArgs = @{
    FilePath = 'java'
    WorkingDirectory = $WorkingDirectory
    ArgumentList = $arguments
    WindowStyle = 'Hidden'
    PassThru = $true
}

if ($PSBoundParameters.ContainsKey('StdoutPath') -and $StdoutPath) {
    $processArgs.RedirectStandardOutput = $StdoutPath
}

if ($PSBoundParameters.ContainsKey('StderrPath') -and $StderrPath) {
    $processArgs.RedirectStandardError = $StderrPath
}

$process = Start-Process @processArgs
Write-Output $process.Id
[Environment]::Exit(0)
