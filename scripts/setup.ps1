$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
if (Get-Command uv -ErrorAction SilentlyContinue) {
    if (!(Test-Path .env-local/Scripts/python.exe)) {
        uv venv --python 3.12 .env-local
        if ($LASTEXITCODE) { throw "Python 3.12 requis" }
    }
    uv pip install --python .env-local/Scripts/python.exe -r requirements.txt
} else {
    if (!(Test-Path .env-local/Scripts/python.exe)) { python -m venv .env-local }
    .env-local/Scripts/python.exe -m pip install -r requirements.txt
}
if ($LASTEXITCODE) { throw "Dépendances Python" }
Set-Location frontend
npm.cmd ci
if ($LASTEXITCODE) { throw "Dépendances Node" }
npm.cmd run build
if ($LASTEXITCODE) { throw "Compilation" }
Set-Location (Split-Path $PSScriptRoot)
