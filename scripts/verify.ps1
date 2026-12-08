# One command that checks the project is healthy. Run from the project root in NORMAL PowerShell:
#   .\scripts\verify.ps1
# A task is not "done" until this passes (plus a browser check for UI changes).
$ErrorActionPreference = 'Stop'
$failed = @()

function Test-Step($name, [scriptblock]$check) {
  Write-Host "--- $name" -ForegroundColor Cyan
  & $check
  if ($LASTEXITCODE -ne 0) { $script:failed += $name; Write-Host "FAIL: $name" -ForegroundColor Red }
  else { Write-Host "ok" -ForegroundColor Green }
}

# 1. Types (TypeScript compiler, no output files) for both apps.
Test-Step 'backend typecheck' { npm --prefix backend run typecheck --silent }
Test-Step 'frontend typecheck' { npm --prefix frontend run typecheck --silent }

# 2. Automated tests, once the backend has a "test" script.
if ((Get-Content backend\package.json -Raw) -match '"test"') {
  Test-Step 'backend tests' { npm --prefix backend test --silent }
}
Test-Step 'frontend tests' { npm --prefix frontend test --silent }

# 3. The running stack: all services up, and the API can reach the database.
Test-Step 'compose services (3 running)' {
  $running = @(docker compose ps --status running --services)
  Write-Host ($running -join ', ')
  $global:LASTEXITCODE = [int]($running.Count -ne 3)
}
Test-Step 'GET /api/health' {
  try { $r = Invoke-RestMethod http://localhost:3000/api/health; $r | ConvertTo-Json -Compress; $global:LASTEXITCODE = [int]($r.status -ne 'ok') }
  catch { Write-Host $_; $global:LASTEXITCODE = 1 }
}

# 4. Integration tests: real HTTP requests to the running api (needs step 3 to be up).
Test-Step 'integration tests (real requests)' { npm --prefix backend run test:integration --silent }

if ($failed) { Write-Host "`nFAILED: $($failed -join ', ')" -ForegroundColor Red; exit 1 }
Write-Host "`nAll checks passed." -ForegroundColor Green
