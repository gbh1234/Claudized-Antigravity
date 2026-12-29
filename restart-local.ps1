$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$log=Join-Path $PSScriptRoot 'restart.log'
try {
  $id=[int](Get-Content .watch.pid)
  $p=Get-CimInstance Win32_Process -Filter "ProcessId=$id"
  if ($p.Name -ne 'node.exe' -or !$p.CommandLine.Contains((Join-Path $PSScriptRoot 'inject.js')) -or !$p.CommandLine.Contains('--watch')) {throw 'Watcher mismatch'}
  & node.exe remove.js --keep-gemini *> $log
  Start-Sleep -Milliseconds 900
  Start-Process -FilePath "$env:WINDIR\System32\wscript.exe" -ArgumentList ('"'+(Join-Path $PSScriptRoot 'watch-hidden.vbs')+'"') -WindowStyle Hidden
} catch { $_.Exception.Message | Out-File $log }
