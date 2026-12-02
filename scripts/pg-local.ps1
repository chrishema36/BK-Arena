param(
  [ValidateSet('init', 'start', 'stop', 'status')]
  [string]$Action = 'start'
)

$pgBin = "C:\Program Files\PostgreSQL\18\bin"
$root = Split-Path -Parent $PSScriptRoot
$dataDir = Join-Path $root ".pgdata"
$logFile = Join-Path $dataDir "postgres.log"
$port = 55432

if (-not (Test-Path $pgBin)) {
  Write-Error "PostgreSQL 18 binaries not found at $pgBin"
  exit 1
}

function Init-Cluster {
  if (-not (Test-Path (Join-Path $dataDir "PG_VERSION"))) {
    New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
    & "$pgBin\initdb.exe" -D $dataDir -U postgres -A trust -E UTF8 --locale=C | Out-Host
    Add-Content (Join-Path $dataDir "postgresql.conf") "`nport = $port`nlisten_addresses = '127.0.0.1'`n"
  }
}

switch ($Action) {
  'init' {
    Init-Cluster
  }
  'start' {
    Init-Cluster
    $status = & "$pgBin\pg_ctl.exe" -D $dataDir status 2>&1
    if ($LASTEXITCODE -ne 0) {
      & "$pgBin\pg_ctl.exe" -D $dataDir -l $logFile -o "-p $port" start | Out-Host
      Start-Sleep -Seconds 2
    }
    $roleExists = & "$pgBin\psql.exe" -h 127.0.0.1 -p $port -U postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname='bkarena';"
    if ($roleExists -ne "1") {
      & "$pgBin\psql.exe" -h 127.0.0.1 -p $port -U postgres -c "CREATE USER bkarena WITH SUPERUSER PASSWORD 'bkarena_dev_pass';" | Out-Host
    }
    $dbExists = & "$pgBin\psql.exe" -h 127.0.0.1 -p $port -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='bk_arena';"
    if ($dbExists -ne "1") {
      & "$pgBin\psql.exe" -h 127.0.0.1 -p $port -U postgres -c "CREATE DATABASE bk_arena OWNER bkarena;" | Out-Host
    }
    Write-Output "PostgreSQL local dev cluster ready on 127.0.0.1:$port (db: bk_arena)"
  }
  'stop' {
    if (Test-Path (Join-Path $dataDir "PG_VERSION")) {
      & "$pgBin\pg_ctl.exe" -D $dataDir stop -m fast | Out-Host
    }
  }
  'status' {
    & "$pgBin\pg_ctl.exe" -D $dataDir status
  }
}
