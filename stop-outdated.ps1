param([int]$WatcherId)
$ErrorActionPreference='Stop'
$entry=Join-Path $PSScriptRoot 'inject.js'
$p=Get-CimInstance Win32_Process -Filter "ProcessId=$WatcherId"
if(!$p){exit 0}
$pattern='(?i)^("[^"]*node(?:\.exe)?"|\S*node(?:\.exe)?)\s+"?'+[regex]::Escape($entry)+'"?\s+--watch\s*$'
if($p.Name -ne 'node.exe' -or $p.CommandLine -notmatch $pattern){throw 'Watcher identity mismatch'}
$process=Get-Process -Id $WatcherId
if([Math]::Abs(($process.StartTime-$p.CreationDate).TotalSeconds) -gt 1){throw 'Process changed'}
if([int](Get-Content -LiteralPath (Join-Path $PSScriptRoot '.watch.pid')) -ne $WatcherId){throw 'PID changed'}
$process.Kill()
$process.WaitForExit(4000) | Out-Null
