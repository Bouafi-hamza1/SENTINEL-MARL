$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
.env-local/Scripts/python.exe -m pytest -q
if ($LASTEXITCODE) {throw "Tests Python"}
Set-Location frontend
npm.cmd test
if ($LASTEXITCODE) {throw "Tests interface"}
npm.cmd run build
if ($LASTEXITCODE) {throw "Compilation"}
Set-Location (Split-Path $PSScriptRoot)
