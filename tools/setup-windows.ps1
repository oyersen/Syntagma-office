$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
  & node tools/setup-local.mjs --check-runtime
  if ($LASTEXITCODE -ne 0) { throw 'Node runtime check failed.' }
  & npm.cmd ci --ignore-scripts --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
  & npm.cmd run setup:local
  if ($LASTEXITCODE -ne 0) { throw 'Local configuration failed.' }
  & npm.cmd run check
  if ($LASTEXITCODE -ne 0) { throw 'Syntax checks failed.' }
  Write-Host 'Local setup finished. Run npm.cmd test and npm.cmd run start:beta.'
} finally { Pop-Location }
