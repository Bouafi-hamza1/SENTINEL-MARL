param([int]$Port=8000)
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
if (!(Test-Path frontend/dist/index.html)) {throw "Exécutez scripts/setup.ps1"}
New-Item -ItemType Directory -Force results | Out-Null
if (Test-Path results/server.json) {
    $old=Get-Content results/server.json -Raw | ConvertFrom-Json
    $running=Get-Process -Id $old.id -ErrorAction SilentlyContinue
    if ($running -and $running.StartTime.ToUniversalTime().Ticks.ToString() -eq $old.started) { Write-Output $old.url; return }
}
$url="http://127.0.0.1:$Port"
$proc=Start-Process -WindowStyle Hidden -FilePath .env-local/Scripts/python.exe -ArgumentList '-m','uvicorn','backend.app.main:app','--host','127.0.0.1','--port',$Port -RedirectStandardError results/api.log -RedirectStandardOutput results/requests.log -PassThru
@{id=$proc.Id;started=$proc.StartTime.ToUniversalTime().Ticks.ToString();url=$url} | ConvertTo-Json | Set-Content results/server.json
foreach($i in 1..90){
    Start-Sleep -Milliseconds 500
    if($proc.HasExited){throw "Voir results/api.log"}
    try { if ((Invoke-RestMethod "$url/api/health" -TimeoutSec 2).online) {Write-Output $url;return} } catch {}
}
throw "Serveur indisponible, voir results/api.log"
