# Backs up the AI server's data (ai-server\storage) to a folder that OneDrive
# copies to the cloud, so a broken disk, a stolen computer or ransomware does
# not lose the teachers, payments, eFiles and curriculum (security review,
# December 2026).
#
#   install-ai-backup.bat        run once: a backup every day at 20:00 (and at the next start-up if the computer was off)
#   backup-ai-now.bat            a backup right now
#   restore-ai-backup.bat        put a backup back (see scripts\restore-backup.ps1)
#
# What goes in a backup:
#   every day      storage\ without the search index (storage\chroma, ~125 MB,
#                  which can be rebuilt with "Re-index all"), logs or .env files
#   every Sunday   the same plus the search index
# Kept: the last 14 daily backups and the last 6 Sunday backups; older ones are deleted.
#
# Encryption: if ai-server\.env has BACKUP_PASSWORD=..., each backup is
# encrypted with it (AES-256) and named .zip.enc; without the password nobody
# can open it, including you, so keep the password somewhere safe (not only on
# this computer). Without BACKUP_PASSWORD the backup is a plain .zip and the
# log says so.
#
# Where: BACKUP_DIR in ai-server\.env, or else the -Destination given when the
# task was installed (your OneDrive folder), or else ai-server\backups.
param(
  [ValidateSet('backup', 'install', 'uninstall')][string]$Action = 'backup',
  [string]$Destination = ''
)

$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$Root = Split-Path -Parent $PSScriptRoot           # ai-server
$Storage = Join-Path $Root 'storage'
$TaskName = 'Kalabo AI server backup'
$LogFile = Join-Path $Storage 'backup.log'

function Say([string]$text, [string]$colour = 'Gray') {
  Write-Host "  $text" -ForegroundColor $colour
  try { Add-Content -Path $LogFile -Value ("{0}  {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $text) -Encoding UTF8 } catch {}
}

function Read-DotEnv([string]$name) {
  $file = Join-Path $Root '.env'
  if (-not (Test-Path $file)) { return '' }
  foreach ($line in Get-Content -Path $file -Encoding UTF8) {
    if ($line -match "^\s*$name\s*=\s*(.*)\s*$") { return $Matches[1].Trim().Trim('"').Trim("'") }
  }
  return ''
}

function Get-Destination {
  $fromEnv = Read-DotEnv 'BACKUP_DIR'
  if ($fromEnv) { return $fromEnv }
  if ($Destination) { return $Destination }
  return (Join-Path $Root 'backups')
}

# -- Encryption: AES-256-CBC, key from the password (PBKDF2-SHA256, 200 000 rounds),
# with an HMAC-SHA256 seal so a damaged or altered file is noticed on restore.
# File layout: "KABK1" | salt (16) | iv (16) | encrypted zip | seal (32).
function Protect-File([string]$inFile, [string]$outFile, [string]$password) {
  $salt = New-Object byte[] 16; $iv = New-Object byte[] 16
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create(); $rng.GetBytes($salt); $rng.GetBytes($iv)
  $kdf = New-Object Security.Cryptography.Rfc2898DeriveBytes($password, $salt, 200000, [Security.Cryptography.HashAlgorithmName]::SHA256)
  $encKey = $kdf.GetBytes(32); $macKey = $kdf.GetBytes(32)
  $aes = [Security.Cryptography.Aes]::Create(); $aes.Key = $encKey; $aes.IV = $iv
  $aes.Mode = 'CBC'; $aes.Padding = 'PKCS7'
  $out = [IO.File]::Open($outFile, 'Create')
  try {
    $magic = [Text.Encoding]::ASCII.GetBytes('KABK1')
    $out.Write($magic, 0, $magic.Length); $out.Write($salt, 0, 16); $out.Write($iv, 0, 16)
    $crypto = New-Object Security.Cryptography.CryptoStream($out, $aes.CreateEncryptor(), 'Write')
    $in = [IO.File]::OpenRead($inFile)
    try { $in.CopyTo($crypto) } finally { $in.Dispose() }
    $crypto.FlushFinalBlock()
  } finally { $out.Dispose() }
  # Seal everything written so far.
  $hmac = New-Object Security.Cryptography.HMACSHA256(, $macKey)
  $data = [IO.File]::OpenRead($outFile)
  try { $seal = $hmac.ComputeHash($data) } finally { $data.Dispose() }
  $append = [IO.File]::Open($outFile, 'Append')
  try { $append.Write($seal, 0, $seal.Length) } finally { $append.Dispose() }
}

function Remove-Old([string]$dir, [string]$pattern, [int]$keep) {
  Get-ChildItem -Path $dir -Filter $pattern -File -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending | Select-Object -Skip $keep |
    ForEach-Object { Remove-Item -LiteralPath $_.FullName -Force; Say "Removed old backup $($_.Name)" }
}

function Invoke-Backup {
  $dest = Get-Destination
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  $weekly = (Get-Date).DayOfWeek -eq 'Sunday'
  $kind = if ($weekly) { 'weekly' } else { 'daily' }
  $stamp = Get-Date -Format 'yyyy-MM-dd_HHmm'
  $work = Join-Path $env:TEMP "kalabo-ai-backup-$stamp"
  $copy = Join-Path $work 'storage'
  New-Item -ItemType Directory -Force -Path $copy | Out-Null
  try {
    # Copy first (files in use are copied as they are), then zip the copy.
    $exclude = @('/XF', '*.log', '.env*', 'supervisor.pid', '/XD', (Join-Path $Storage 'backups'))
    if (-not $weekly) { $exclude += (Join-Path $Storage 'chroma') }
    & robocopy.exe $Storage $copy /E /R:2 /W:2 /NFL /NDL /NJH /NJS /NP @exclude | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "copying storage failed (robocopy code $LASTEXITCODE)" }
    $zip = Join-Path $work "kalabo-ai-$kind-$stamp.zip"
    Compress-Archive -Path (Join-Path $copy '*') -DestinationPath $zip -CompressionLevel Optimal
    $password = Read-DotEnv 'BACKUP_PASSWORD'
    if ($password) {
      $final = Join-Path $dest ((Split-Path -Leaf $zip) + '.enc')
      Protect-File $zip $final $password
      $note = 'encrypted'
    } else {
      $final = Join-Path $dest (Split-Path -Leaf $zip)
      Copy-Item -LiteralPath $zip -Destination $final -Force
      $note = 'NOT encrypted: add BACKUP_PASSWORD=... to ai-server\.env'
    }
    $mb = [Math]::Round((Get-Item -LiteralPath $final).Length / 1MB, 1)
    Say "Backup done ($kind, $mb MB, $note): $final" 'Green'
    Remove-Old $dest 'kalabo-ai-daily-*' 14
    Remove-Old $dest 'kalabo-ai-weekly-*' 6
  } finally {
    Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
  }
}

switch ($Action) {
  'backup' {
    try { Invoke-Backup } catch { Say "BACKUP FAILED: $($_.Exception.Message)" 'Red'; exit 1 }
  }
  'install' {
    if (-not $Destination) {
      $one = $env:OneDrive
      if (-not $one) { $one = Join-Path $env:USERPROFILE 'OneDrive' }
      $Destination = if (Test-Path $one) { Join-Path $one 'Kalabo AI backups' } else { Join-Path $Root 'backups' }
    }
    $ps = (Get-Command powershell.exe).Source
    $arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Action backup -Destination `"$Destination`""
    $taskAction = New-ScheduledTaskAction -Execute $ps -Argument $arguments -WorkingDirectory $Root
    $trigger = New-ScheduledTaskTrigger -Daily -At '20:00'
    $principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
    # A computer that was off at 20:00 makes the backup when it next starts.
    $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
      -ExecutionTimeLimit (New-TimeSpan -Hours 2) -MultipleInstances IgnoreNew
    Register-ScheduledTask -TaskName $TaskName -Action $taskAction -Trigger $trigger -Principal $principal -Settings $settings -Force `
      -Description "Backs up ai-server\storage every day at 20:00 to $Destination (log: ai-server\storage\backup.log)" | Out-Null
    Say "Done: a backup every day at 20:00, to $Destination" 'Green'
    if (-not (Read-DotEnv 'BACKUP_PASSWORD')) { Say 'Tip: add BACKUP_PASSWORD=... (a long passphrase) to ai-server\.env so backups are encrypted.' 'Yellow' }
    Say 'Making the first backup now...'
    try { Invoke-Backup } catch { Say "BACKUP FAILED: $($_.Exception.Message)" 'Red' }
  }
  'uninstall' {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
    Say 'The daily backup is switched off (backups already made are kept).' 'Yellow'
  }
}
