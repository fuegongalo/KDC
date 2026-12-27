# Installs the newest KDC zip from the Downloads folder. It makes a backup first.
# It never replaces the database, the .env file or the uploaded files.
param([string]$Project = $PSScriptRoot, [string]$Downloads = "",
      [string]$Backups = (Join-Path $HOME "KDC-backups"), [switch]$Yes)
$ErrorActionPreference = "Stop"
$skipDirs = @("node_modules", ".venv", "dist", "__pycache__", ".git", ".pytest_cache")

function Stop-Update($text) { Write-Host "`n$text" -ForegroundColor Red; exit 1 }
function Read-Version($root) {
    $file = Join-Path $root "backend/app/version.py"
    if ((Test-Path $file) -and ((Get-Content $file -Raw) -match '"(\d+\.\d+\.\d+)"')) { return [version]$Matches[1] }
    return $null
}
function Read-Hash($file) { if (Test-Path $file) { (Get-FileHash $file).Hash } else { "" } }
function Copy-Tree($from, $to, $skip) {
    New-Item -ItemType Directory -Force -Path $to | Out-Null
    foreach ($item in Get-ChildItem -LiteralPath $from -Force) {
        if ($item.PSIsContainer) {
            if ($skip -notcontains $item.Name) { Copy-Tree $item.FullName (Join-Path $to $item.Name) $skip }
        } else { Copy-Item -LiteralPath $item.FullName -Destination (Join-Path $to $item.Name) -Force }
    }
}
function Test-Port($port) {
    $client = New-Object System.Net.Sockets.TcpClient
    try { $client.Connect("localhost", $port); return $true } catch { return $false } finally { $client.Close() }
}

if (-not (Read-Version $Project)) { Stop-Update "Put this file in your KDC project folder, next to the backend folder." }
if ((Test-Port 8000) -or (Test-Port 5173)) { Stop-Update "KDC is running. Close the backend and frontend windows. Then try again." }
if (-not $Downloads) {
    try { $Downloads = (New-Object -ComObject Shell.Application).NameSpace("shell:Downloads").Self.Path }
    catch { $Downloads = Join-Path $HOME "Downloads" }
}
$zip = Get-ChildItem -Path $Downloads -Filter "kdc*.zip" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $zip) { Stop-Update "No KDC zip file is in $Downloads. Download the new zip first." }

$temp = Join-Path ([IO.Path]::GetTempPath()) "kdc-update"
if (Test-Path $temp) { Remove-Item $temp -Recurse -Force }
try {
    Expand-Archive -LiteralPath $zip.FullName -DestinationPath $temp
    $source = Join-Path $temp "kdc"
    $new = Read-Version $source
    if (-not $new) { Stop-Update "$($zip.Name) is not a KDC update." }
    $old = Read-Version $Project
    Write-Host "Zip file:          $($zip.Name)"
    Write-Host "Your version:      $old"
    Write-Host "Version in zip:    $new"
    if ($new -lt $old) { Stop-Update "The zip is older than your version. Nothing changed." }
    if (-not $Yes -and (Read-Host "Type Y and press Enter to install") -ne "Y") { Stop-Update "Cancelled. Nothing changed." }

    $backup = Join-Path $Backups ("{0}-v{1}" -f (Get-Date -Format "yyyy-MM-dd-HHmmss"), $old)
    Write-Host "Making a backup: $backup"
    Copy-Tree $Project $backup $skipDirs

    $needs = @("backend/requirements.txt", "backend/requirements-dev.txt", "frontend/package.json")
    $before = $needs | ForEach-Object { Read-Hash (Join-Path $Project $_) }

    # Protect local data, even if a zip contains it by mistake.
    Get-ChildItem $source -Recurse -Force -File |
        Where-Object { $_.Name -eq ".env" -or $_.Extension -eq ".db" } | Remove-Item -Force
    Write-Host "Copying the new files"
    Copy-Tree $source $Project ($skipDirs + "storage")

    $after = $needs | ForEach-Object { Read-Hash (Join-Path $Project $_) }
    if ($before[0] -ne $after[0] -or $before[1] -ne $after[1]) {
        Write-Host "Installing new backend packages"
        & (Join-Path $Project "backend/.venv/Scripts/python.exe") -m pip install -r (Join-Path $Project "backend/requirements-dev.txt")
        if ($LASTEXITCODE -ne 0) { Stop-Update "Package installation failed. Run 1-setup-backend.bat." }
    }
    if ($before[2] -ne $after[2]) {
        Write-Host "Checking frontend packages"
        Push-Location (Join-Path $Project "frontend")
        & npm install
        $code = $LASTEXITCODE
        Pop-Location
        if ($code -ne 0) { Stop-Update "Frontend installation failed. Send a screenshot of this window." }
    }
    # Keep the three newest backups to save disk space.
    Get-ChildItem $Backups -Directory | Where-Object { $_.Name -match '^\d{4}-\d\d-\d\d-\d{6}-v' } |
        Sort-Object Name -Descending | Select-Object -Skip 3 | Remove-Item -Recurse -Force
    Write-Host "`nDone. KDC is now version $new. Double-click 0-start-kdc.bat." -ForegroundColor Green
} catch {
    Stop-Update "The update stopped: $($_.Exception.Message)`nSend a screenshot of this window. Your backup is in $Backups."
} finally {
    if (Test-Path $temp) { Remove-Item $temp -Recurse -Force }
}
