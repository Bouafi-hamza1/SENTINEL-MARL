$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
if (!(Test-Path results/server.json)) {return}
$state=Get-Content results/server.json -Raw | ConvertFrom-Json
$proc=Get-Process -Id $state.id -ErrorAction SilentlyContinue
if ($proc -and $proc.ProcessName -eq 'python' -and $proc.StartTime.ToUniversalTime().Ticks.ToString() -eq $state.started) {
    if ((Invoke-RestMethod "$($state.url)/api/runs") | Where-Object status -In @('running','queued','pausing','paused','cancelling')) {throw "Terminez les travaux actifs avant l'arrêt."}
    .env-local/Scripts/python.exe -c "import psutil; p=psutil.Process($($proc.Id)); children=p.children(recursive=True); [c.terminate() for c in children if c.name().lower()=='python.exe']; p.terminate() if p.is_running() else None"
}
