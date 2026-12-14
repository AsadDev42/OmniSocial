# Sets the login password of the deployed WhatsApp tool, then redeploys it so the owner
# account (OWNER_EMAIL + this password) is created on the next start.
#
# The password is asked with hidden typing and goes to the Prisma CLI only through an
# environment variable of this window: it is never written to a file or printed.
# Run it from anywhere:  powershell -ExecutionPolicy Bypass -File .\set-owner-password.ps1
#
# An owner that already exists in the database is kept as it is, so this sets the FIRST
# login. To change a password later, change it in the database (or recreate the owner).

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$secure = Read-Host "Choose the tool's login password (typing is hidden)" -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
}
if ($plain.Length -lt 8) {
  Write-Host "That is too short. Use at least 8 characters, longer is better: the dashboard is on the public internet." -ForegroundColor Red
  exit 1
}

$env:OWNER_PASSWORD = $plain
npx prisma project env add OWNER_PASSWORD --role production
if ($LASTEXITCODE -ne 0) {
  # The variable may already exist from an earlier run.
  npx prisma project env update OWNER_PASSWORD --role production
}
$saved = ($LASTEXITCODE -eq 0)
Remove-Item Env:OWNER_PASSWORD -ErrorAction SilentlyContinue
if (-not $saved) {
  Write-Host "Could not save the password with the Prisma CLI. Nothing was deployed." -ForegroundColor Red
  exit 1
}

npx prisma deploy module.ts --yes
if ($LASTEXITCODE -eq 0) {
  $dashboardUrl = if ($env:PRISMA_COMPUTE_URL) { $env:PRISMA_COMPUTE_URL } else { "https://your-deployment.prisma.build" }
  Write-Host ""
  Write-Host "Done. Log in at $dashboardUrl with the email from OWNER_EMAIL and the password you just typed." -ForegroundColor Green
} else {
  Write-Host "The password was saved but the deploy failed. Run:  npx prisma deploy module.ts --yes" -ForegroundColor Yellow
}
