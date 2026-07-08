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

$nextProcessPattern = [regex]::Escape($root) + ".*node_modules.*next.*(dist.*bin.*next|start-server)"
$existing = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
  Where-Object { $_.CommandLine -match $nextProcessPattern } |
  Sort-Object ParentProcessId -Descending

foreach ($process in $existing) {
  Write-Host "Stopping existing Vaakya dev server process $($process.ProcessId)."
  Stop-Process -Id $process.ProcessId -Force -ErrorAction SilentlyContinue
}

$listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
foreach ($listener in $listeners) {
  $process = Get-CimInstance Win32_Process -Filter "ProcessId = $($listener.OwningProcess)" -ErrorAction SilentlyContinue
  if ($process -and $process.CommandLine -match $nextProcessPattern) {
    Write-Host "Stopping stale listener on port $Port, process $($listener.OwningProcess)."
    Stop-Process -Id $listener.OwningProcess -Force -ErrorAction SilentlyContinue
  }
}

if (-not $SkipClean) {
  $cacheDirs = @(
    (Join-Path $root ".next"),
    (Join-Path $root ".next-dev")
  )

  foreach ($cacheDir in $cacheDirs) {
    if (-not (Test-Path -LiteralPath $cacheDir)) {
      continue
    }

    Write-Host "Clearing stale Next.js dev cache: $(Split-Path -Leaf $cacheDir)."
    for ($attempt = 1; $attempt -le 3; $attempt++) {
      try {
        Remove-Item -LiteralPath $cacheDir -Recurse -Force
        break
      }
      catch {
        if ($attempt -eq 3) {
          throw
        }
        Start-Sleep -Milliseconds 500
      }
    }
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
