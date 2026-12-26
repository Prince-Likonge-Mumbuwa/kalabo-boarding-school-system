# Puts an AI server backup back (made by scripts\backup-storage.ps1).
#
#   restore-ai-backup.bat              lists your backups and restores the one you pick
#
# Safe by design: it never overwrites ai-server\storage. It unpacks the backup
# into ai-server\storage-restored-<date>. To use it: stop the AI server
# (stop-ai-server.bat), rename storage to storage-old and storage-restored-<date>
# to storage, then start the server again (start-ai-server.bat). If the backup
# had no search index (a daily one), open the superAdmin console and press
# "Re-index all" once.
#
# An encrypted backup (.zip.enc) needs BACKUP_PASSWORD from ai-server\.env;
# if that is gone, you are asked to type the password.
param([string]$File = '')

$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$Root = Split-Path -Parent $PSScriptRoot

function Say([string]$text, [string]$colour = 'Gray') { Write-Host "  $text" -ForegroundColor $colour }

function Read-DotEnv([string]$name) {
  $file = Join-Path $Root '.env'
  if (-not (Test-Path $file)) { return '' }
  foreach ($line in Get-Content -Path $file -Encoding UTF8) {
    if ($line -match "^\s*$name\s*=\s*(.*)\s*$") { return $Matches[1].Trim().Trim('"').Trim("'") }
  }
  return ''
}

function Unprotect-File([string]$inFile, [string]$outFile, [string]$password) {
  $bytesTotal = (Get-Item -LiteralPath $inFile).Length
  $in = [IO.File]::OpenRead($inFile)
  try {
    $magic = New-Object byte[] 5; [void]$in.Read($magic, 0, 5)
    if ([Text.Encoding]::ASCII.GetString($magic) -ne 'KABK1') { throw 'This is not a Kalabo AI backup file.' }
    $salt = New-Object byte[] 16; [void]$in.Read($salt, 0, 16)
    $iv = New-Object byte[] 16; [void]$in.Read($iv, 0, 16)
    $kdf = New-Object Security.Cryptography.Rfc2898DeriveBytes($password, $salt, 200000, [Security.Cryptography.HashAlgorithmName]::SHA256)
    $encKey = $kdf.GetBytes(32); $macKey = $kdf.GetBytes(32)
    # Check the seal first: a wrong password or a damaged file stops here.
    $in.Position = 0
    $hmac = New-Object Security.Cryptography.HMACSHA256(, $macKey)
    $body = $bytesTotal - 32
    $buffer = New-Object byte[] 1048576; $left = $body
    while ($left -gt 0) {
      $n = $in.Read($buffer, 0, [Math]::Min($buffer.Length, $left))
      [void]$hmac.TransformBlock($buffer, 0, $n, $null, 0); $left -= $n
    }
    [void]$hmac.TransformFinalBlock((New-Object byte[] 0), 0, 0)
    $seal = New-Object byte[] 32; [void]$in.Read($seal, 0, 32)
    if ([Convert]::ToBase64String($hmac.Hash) -ne [Convert]::ToBase64String($seal)) { throw 'Wrong password, or the backup file is damaged.' }
    # Decrypt.
    $aes = [Security.Cryptography.Aes]::Create(); $aes.Key = $encKey; $aes.IV = $iv; $aes.Mode = 'CBC'; $aes.Padding = 'PKCS7'
    $in.Position = 37
    $out = [IO.File]::Open($outFile, 'Create')
    try {
      $crypto = New-Object Security.Cryptography.CryptoStream($out, $aes.CreateDecryptor(), 'Write')
      $left = $body - 37
      while ($left -gt 0) {
        $n = $in.Read($buffer, 0, [Math]::Min($buffer.Length, $left))
        $crypto.Write($buffer, 0, $n); $left -= $n
      }
      $crypto.FlushFinalBlock()
    } finally { $out.Dispose() }
  } finally { $in.Dispose() }
}

if (-not $File) {
  $dirs = @((Read-DotEnv 'BACKUP_DIR'), (Join-Path ($(if ($env:OneDrive) { $env:OneDrive } else { Join-Path $env:USERPROFILE 'OneDrive' })) 'Kalabo AI backups'), (Join-Path $Root 'backups')) | Where-Object { $_ -and (Test-Path $_) }
  $found = @($dirs | ForEach-Object { Get-ChildItem -Path $_ -Filter 'kalabo-ai-*' -File } | Sort-Object LastWriteTime -Descending)
  if ($found.Count -eq 0) { Say 'No backups found.' 'Red'; exit 1 }
  Say 'Backups (newest first):'
  for ($i = 0; $i -lt [Math]::Min(20, $found.Count); $i++) { Say ("{0,2}. {1}  ({2} MB)" -f ($i + 1), $found[$i].Name, [Math]::Round($found[$i].Length / 1MB, 1)) }
  $pick = Read-Host '  Number of the backup to restore'
  $File = $found[[int]$pick - 1].FullName
}

$stamp = Get-Date -Format 'yyyy-MM-dd_HHmm'
$target = Join-Path $Root "storage-restored-$stamp"
$zip = $File
$temp = $null
if ($File.EndsWith('.enc')) {
  $password = Read-DotEnv 'BACKUP_PASSWORD'
  if (-not $password) {
    $secure = Read-Host '  Backup password' -AsSecureString
    $password = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
  }
  $temp = Join-Path $env:TEMP "kalabo-restore-$stamp.zip"
  Unprotect-File $File $temp $password
  $zip = $temp
}
try {
  Expand-Archive -LiteralPath $zip -DestinationPath $target -Force
  Say "Restored into $target" 'Green'
  Say 'To use it: stop-ai-server.bat, rename storage -> storage-old and this folder -> storage, then start-ai-server.bat.'
} finally {
  if ($temp) { Remove-Item -LiteralPath $temp -Force -ErrorAction SilentlyContinue }
}
