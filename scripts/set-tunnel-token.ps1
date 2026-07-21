# Sets CLOUDFLARE_TUNNEL_TOKEN in .env without echoing the token to the screen.
# Run from the project folder:
#   powershell -ExecutionPolicy Bypass -File scripts\set-tunnel-token.ps1
# You can paste EITHER the bare token (eyJ...) OR the whole install command —
# this script extracts the token either way.
$ErrorActionPreference = 'Stop'
$envPath = Join-Path $PSScriptRoot '..\.env'
if (-not (Test-Path $envPath)) { Write-Host ".env not found. Copy .env.example to .env first." -ForegroundColor Red; exit 1 }

Write-Host "Paste your Cloudflare token OR the whole install command, then Enter (hidden input):" -ForegroundColor Cyan
$secure = Read-Host -AsSecureString
$raw = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
if ([string]::IsNullOrWhiteSpace($raw)) { Write-Host "Nothing entered." -ForegroundColor Yellow; exit 1 }

# Extract the token: the longest whitespace-separated chunk that starts with 'eyJ'
$token = $null
foreach ($word in ($raw -split '\s+')) {
  if ($word -like 'eyJ*') { if (-not $token -or $word.Length -gt $token.Length) { $token = $word } }
}
if (-not $token) { $token = $raw.Trim() }   # assume they pasted the bare token
$token = $token.Trim().TrimEnd('"').TrimStart('"')

$lines = Get-Content $envPath
$found = $false
$out = foreach ($l in $lines) {
  if ($l -match '^\s*CLOUDFLARE_TUNNEL_TOKEN\s*=') { $found = $true; "CLOUDFLARE_TUNNEL_TOKEN=$token" }
  else { $l }
}
if (-not $found) { $out += "CLOUDFLARE_TUNNEL_TOKEN=$token" }
Set-Content -Path $envPath -Value $out -Encoding UTF8
Write-Host "OK - token saved to .env (length: $($token.Length) chars). It was not displayed." -ForegroundColor Green
Write-Host "Next:  docker compose up -d --build" -ForegroundColor Cyan
