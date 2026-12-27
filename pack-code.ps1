# Makes a zip of the KDC code for review. It does not include client data, passwords or large folders.
param([string]$Project = $PSScriptRoot, [string]$Out = "")
$ErrorActionPreference = "Stop"
if (-not $Out) {
    try { $dl = (New-Object -ComObject Shell.Application).NameSpace("shell:Downloads").Self.Path }
    catch { $dl = Join-Path $HOME "Downloads" }
    $Out = Join-Path $dl "send-to-claude.zip"
}
if (-not (Test-Path (Join-Path $Project "backend/app/version.py"))) { Write-Host "Put this file in your KDC project folder." -ForegroundColor Red; exit 1 }
$skipDirs = @("node_modules", ".venv", "dist", "__pycache__", ".git", ".pytest_cache", "storage")
$skipTypes = @(".db", ".csv", ".xls", ".xlsx", ".zip", ".log")
$temp = Join-Path ([IO.Path]::GetTempPath()) "kdc-pack"
if (Test-Path $temp) { Remove-Item $temp -Recurse -Force }
function Copy-Code($from, $to) {
    New-Item -ItemType Directory -Force -Path $to | Out-Null
    foreach ($item in Get-ChildItem -LiteralPath $from -Force) {
        if ($item.PSIsContainer) { if ($skipDirs -notcontains $item.Name) { Copy-Code $item.FullName (Join-Path $to $item.Name) } }
        elseif ($skipTypes -notcontains $item.Extension -and ($item.Name -notlike ".env*" -or $item.Name -eq ".env.example")) {
            Copy-Item -LiteralPath $item.FullName -Destination $to
        }
    }
}
Copy-Code $Project (Join-Path $temp "kdc")
Compress-Archive -Path (Join-Path $temp "kdc") -DestinationPath $Out -Force
Remove-Item $temp -Recurse -Force
Write-Host "Done. Attach this file in the chat: $Out" -ForegroundColor Green
