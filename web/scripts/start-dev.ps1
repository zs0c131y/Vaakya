param(
  [int]$Port = 3000,
  [string]$Hostname = "",
  [switch]$Logged,
  [switch]$SkipClean
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$logs = Join-Path $root "logs"
New-Item -ItemType Directory -Path $logs -Force | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$outLog = Join-Path $logs "dev-server-$timestamp.out.log"
$errLog = Join-Path $logs "dev-server-$timestamp.err.log"

$nextServerPattern = [regex]::Escape($root) + ".*node_modules.*next.*start-server"
$existing = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
  Where-Object { $_.CommandLine -match $nextServerPattern }

foreach ($process in $existing) {
  Write-Host "Stopping existing Vaakya dev server process $($process.ProcessId)."
  Stop-Process -Id $process.ProcessId -Force
}

$listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
foreach ($listener in $listeners) {
  $process = Get-CimInstance Win32_Process -Filter "ProcessId = $($listener.OwningProcess)" -ErrorAction SilentlyContinue
  if ($process -and $process.CommandLine -match $nextServerPattern) {
    Write-Host "Stopping stale listener on port $Port, process $($listener.OwningProcess)."
    Stop-Process -Id $listener.OwningProcess -Force
  }
}

if (-not $SkipClean) {
  $nextDir = Join-Path $root ".next-dev"
  if (Test-Path -LiteralPath $nextDir) {
    Write-Host "Clearing stale Next.js dev cache."
    Remove-Item -LiteralPath $nextDir -Recurse -Force
  }
}

Write-Host "Starting Vaakya web dev server on port $Port."
if ($Logged) {
  Write-Host "Logs: $logs"
}

Push-Location $root
try {
  $nextArgs = @("next", "dev", "--port", "$Port")
  if ($Hostname.Trim()) {
    $nextArgs += @("--hostname", $Hostname.Trim())
  }

  if ($Logged) {
    & npx @nextArgs 1> $outLog 2> $errLog
  } else {
    & npx @nextArgs
  }
}
finally {
  Pop-Location
}
