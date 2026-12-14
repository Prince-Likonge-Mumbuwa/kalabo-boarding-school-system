# Controls the AI server's Windows scheduled task "Kalabo AI server".
# Called by the .bat files in the ai-server folder (they ask for administrator rights first):
#   install-ai-autostart.bat  -> install   (once: start with Windows, then start now)
#   restart-ai-server.bat     -> restart
#   stop-ai-server.bat        -> stop
#   ai-server-status.bat      -> status
#   uninstall-ai-autostart.bat-> uninstall
#
# The task runs scripts\supervisor.mjs as the SYSTEM account when the computer
# turns on: no one needs to sign in, there is no window to close by mistake, and
# Windows starts it again if it ever stops.
param([Parameter(Mandatory = $true)][ValidateSet('install', 'uninstall', 'start', 'stop', 'restart', 'status')][string]$Action)

$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$TaskName = 'Kalabo AI server'
$Root = Split-Path -Parent $PSScriptRoot           # ...\ai-server
$Supervisor = Join-Path $Root 'scripts\supervisor.mjs'
$PidFile = Join-Path $Root 'storage\supervisor.pid'
$Log = Join-Path $Root 'storage\ai-server.log'

function Get-Port([string]$name, [int]$default) {
  $envFile = Join-Path $Root '.env'
  if (Test-Path $envFile) {
    $text = Get-Content $envFile -Raw
    if ($name -eq 'PORT' -and $text -match '(?m)^\s*PORT\s*=\s*(\d+)') { return [int]$Matches[1] }
    if ($name -eq 'CHROMA' -and $text -match '(?m)^\s*CHROMA_URL\s*=\s*\S*:(\d+)') { return [int]$Matches[1] }
  }
  return $default
}
$ServerPort = Get-Port 'PORT' 5050
$ChromaPort = Get-Port 'CHROMA' 8100

function Say([string]$text, [string]$colour = 'Gray') { Write-Host "  $text" -ForegroundColor $colour }

function Test-Health {
  try { $r = Invoke-RestMethod -Uri "http://127.0.0.1:$ServerPort/api/health" -TimeoutSec 5; return [bool]$r.ok } catch { return $false }
}

# Every node.exe started from this ai-server folder: the supervisor, ChromaDB, the server.
function Get-OurProcesses {
  $needle = $Root.ToLower().Replace('/', '\')
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
    Where-Object { $_.CommandLine -and $_.CommandLine.ToLower().Replace('/', '\').Contains($needle) }
}

function Stop-Server {
  $task = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
  if ($task -and $task.State -eq 'Running') { Stop-ScheduledTask -TaskName $TaskName }
  # Ending the task stops only the supervisor; stop the programs it started too.
  foreach ($p in @(Get-OurProcesses)) {
    & taskkill.exe /PID $p.ProcessId /T /F *> $null
  }
  if (Test-Path $PidFile) { Remove-Item $PidFile -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Seconds 2
}

# The Cloudflare tunnel (Windows service "cloudflared") is how kalaboboarding.com reaches this
# computer. Without it the AI server runs but teachers cannot reach it.
function Start-Tunnel {
  $tunnel = Get-Service -Name 'cloudflared' -ErrorAction SilentlyContinue
  if (-not $tunnel) { Say 'No Cloudflare tunnel service ("cloudflared") on this computer: teachers cannot reach the AI server from the website.' 'Yellow'; return }
  if ($tunnel.StartType -ne 'Automatic') { Set-Service -Name 'cloudflared' -StartupType Automatic }
  # If the tunnel ever crashes, Windows starts it again after 30 seconds (every time).
  & sc.exe failure cloudflared reset= 86400 actions= restart/30000/restart/30000/restart/30000 *> $null
  if ($tunnel.Status -ne 'Running') {
    Say 'Starting the Cloudflare tunnel...'
    try {
      Start-Service -Name 'cloudflared'
      (Get-Service -Name 'cloudflared').WaitForStatus('Running', [TimeSpan]::FromSeconds(30))
      Say 'The Cloudflare tunnel is running.' 'Green'
    } catch {
      Say "The Cloudflare tunnel would not start: $($_.Exception.Message)" 'Red'
      Say 'Check it in Services (services.msc) -> Cloudflared, or reinstall it with your tunnel token from the Cloudflare dashboard.' 'Yellow'
      $events = Get-WinEvent -FilterHashtable @{ LogName = 'Application'; ProviderName = 'cloudflared' } -MaxEvents 5 -ErrorAction SilentlyContinue
      foreach ($e in $events) { Write-Host "    $($e.TimeCreated)  $($e.Message)" }
    }
  }
}

function Start-Server {
  if (-not (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue)) {
    Say 'The AI server is not set to start with Windows yet. Run install-ai-autostart.bat first.' 'Yellow'
    return $false
  }
  Start-Tunnel
  Start-ScheduledTask -TaskName $TaskName
  Say 'Starting (ChromaDB first, then the AI server). This takes up to a minute...'
  for ($i = 0; $i -lt 60; $i++) {
    if (Test-Health) { Say "The AI server is running: http://localhost:$ServerPort" 'Green'; return $true }
    Start-Sleep -Seconds 2
  }
  Say 'It has not answered yet. Look at the last lines of the log:' 'Yellow'
  if (Test-Path $Log) { Get-Content $Log -Encoding UTF8 -Tail 15 | ForEach-Object { Write-Host "    $_" } }
  return $false
}

function Show-Status {
  $task = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
  if ($task) {
    $info = Get-ScheduledTaskInfo -TaskName $TaskName
    Say "Starts with Windows : yes (task '$TaskName', now $($task.State))" 'Green'
    if ($info.LastRunTime -and $info.LastRunTime.Year -gt 2000) { Say "Last started        : $($info.LastRunTime)" }
  } else {
    Say 'Starts with Windows : NO. Run install-ai-autostart.bat' 'Yellow'
  }
  $up = Test-Health
  Say ("AI server           : " + $(if ($up) { "running, answering on port $ServerPort" } else { "NOT answering on port $ServerPort" })) $(if ($up) { 'Green' } else { 'Red' })
  $chroma = $false
  try { $chroma = (Invoke-WebRequest -Uri "http://127.0.0.1:$ChromaPort/api/v2/heartbeat" -UseBasicParsing -TimeoutSec 5).StatusCode -eq 200 } catch {}
  Say ("ChromaDB            : " + $(if ($chroma) { "running on port $ChromaPort" } else { "not answering on port $ChromaPort" })) $(if ($chroma) { 'Green' } else { 'Red' })
  $tunnel = Get-Service -Name 'cloudflared' -ErrorAction SilentlyContinue
  if ($tunnel) {
    Say ("Cloudflare tunnel   : " + $tunnel.Status + $(if ($tunnel.StartType -ne 'Automatic') { " (start type $($tunnel.StartType): should be Automatic)" } else { '' })) $(if ($tunnel.Status -eq 'Running') { 'Green' } else { 'Red' })
  } else {
    Say 'Cloudflare tunnel   : no "cloudflared" service found on this computer' 'Yellow'
  }
  if ($tunnel -and $tunnel.Status -ne 'Running') { Say 'Teachers cannot reach the AI server while the tunnel is stopped. Run restart-ai-server.bat (it starts the tunnel).' 'Yellow' }
  Write-Host ''
  Say 'Last lines of storage\ai-server.log:'
  if (Test-Path $Log) { Get-Content $Log -Encoding UTF8 -Tail 12 | ForEach-Object { Write-Host "    $_" } }
}

switch ($Action) {
  'install' {
    $node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
    if (-not $node) { Say 'Node.js was not found. Install Node.js, then run this again.' 'Red'; exit 1 }
    if (-not (Test-Path (Join-Path $Root 'node_modules\tsx\dist\cli.mjs'))) { Say 'The AI server packages are missing. In the ai-server folder run: npm install' 'Red'; exit 1 }

    # The old way (a shortcut to start-ai-server.bat in the Startup folder) opened a window
    # that stopped the server when closed. Remove it so the server is not started twice.
    $startups = @([Environment]::GetFolderPath('Startup'), [Environment]::GetFolderPath('CommonStartup'))
    Get-Item 'C:\Users\*\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Startup' -ErrorAction SilentlyContinue | ForEach-Object { $startups += $_.FullName }
    $shell = New-Object -ComObject WScript.Shell
    foreach ($dir in ($startups | Select-Object -Unique)) {
      Get-ChildItem $dir -Filter *.lnk -ErrorAction SilentlyContinue | ForEach-Object {
        $target = $shell.CreateShortcut($_.FullName).TargetPath
        if ($target -and $target.ToLower().EndsWith('start-ai-server.bat')) {
          Remove-Item $_.FullName -Force
          Say "Removed the old Startup shortcut: $($_.FullName)"
        }
      }
      Get-ChildItem $dir -Filter 'start-ai-server.bat' -ErrorAction SilentlyContinue | ForEach-Object { Remove-Item $_.FullName -Force; Say "Removed $($_.FullName)" }
    }

    Stop-Server
    if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) { Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false }

    $taskAction = New-ScheduledTaskAction -Execute $node -Argument "`"$Supervisor`"" -WorkingDirectory $Root
    $trigger = New-ScheduledTaskTrigger -AtStartup
    $trigger.Delay = 'PT30S'   # give the network 30 seconds after the computer starts
    $principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
    # Laptops: keep running on battery. No time limit (the default stops a task after 3 days).
    # If the supervisor itself ever stops, Windows starts it again every minute.
    $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
      -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew
    Register-ScheduledTask -TaskName $TaskName -Action $taskAction -Trigger $trigger -Principal $principal -Settings $settings `
      -Description 'Kalabo Boarding AI server (ChromaDB + AI server), kept running by ai-server\scripts\supervisor.mjs. Logs: ai-server\storage\ai-server.log' | Out-Null
    Say "Done: the AI server now starts by itself whenever this computer turns on (Node: $node)." 'Green'

    Write-Host ''
    [void](Start-Server)
    Write-Host ''
    Say 'Remember: if this computer goes to sleep, teachers cannot use the AI tools.' 'Yellow'
    Say 'Settings > System > Power: set "When plugged in, put my device to sleep after" to Never.' 'Yellow'
  }
  'uninstall' {
    Stop-Server
    if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) { Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false }
    Say 'The AI server no longer starts with Windows, and it has been stopped.' 'Green'
  }
  'start' { [void](Start-Server) }
  'stop' { Stop-Server; Say 'The AI server and ChromaDB are stopped.' 'Green' }
  'restart' { Say 'Stopping...'; Stop-Server; [void](Start-Server) }
  'status' { Show-Status }
}
