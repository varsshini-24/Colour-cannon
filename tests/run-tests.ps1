param(
  [int]$Port = 4110
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

$browserExe = @(
  "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
  "C:\Program Files\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $browserExe) {
  throw "Neither Microsoft Edge nor Google Chrome was found."
}

$job = Start-Job -ScriptBlock {
  param($RootDir, $ListenPort)
  $listener = New-Object System.Net.HttpListener
  $listener.Prefixes.Add("http://127.0.0.1:$ListenPort/")
  $listener.Start()
  $mime = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
  }
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $reqPath = $ctx.Request.Url.LocalPath.TrimStart("/")
    if ([string]::IsNullOrEmpty($reqPath)) { $reqPath = "index.html" }
    $file = Join-Path $RootDir ($reqPath -replace "/", "\")
    if ((Test-Path $file) -and -not (Get-Item $file).PSIsContainer) {
      $ext = [System.IO.Path]::GetExtension($file).ToLower()
      $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
      $bytes = [System.IO.File]::ReadAllBytes($file)
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      $ctx.Response.StatusCode = 200
    } else {
      $ctx.Response.StatusCode = 404
    }
    $ctx.Response.Close()
  }
} -ArgumentList $root, $Port

$profileDir = Join-Path $env:TEMP ("cc-test-profile-" + [guid]::NewGuid().ToString("N"))
$outFile = Join-Path $env:TEMP ("cc-test-dom-" + [guid]::NewGuid().ToString("N") + ".html")
$errFile = Join-Path $env:TEMP ("cc-test-err-" + [guid]::NewGuid().ToString("N") + ".txt")

try {
  Start-Sleep -Milliseconds 300
  New-Item -ItemType Directory -Force -Path $profileDir | Out-Null
  $proc = Start-Process -FilePath $browserExe -ArgumentList @(
    "--headless=new",
    "--disable-gpu",
    "--user-data-dir=`"$profileDir`"",
    "--virtual-time-budget=2500",
    "--dump-dom",
    "http://127.0.0.1:$Port/tests/tests.html"
  ) -Wait -PassThru -NoNewWindow -RedirectStandardOutput $outFile -RedirectStandardError $errFile

  $dom = Get-Content $outFile -Raw
  if ($dom -match '<div id="test-summary" class="summary summary--pass">([^<]+)</div>') {
    Write-Host $matches[1]
    ([regex]::Matches($dom, '<li class="result result--(?:pass|fail)">([^<]+)</li>')) | ForEach-Object {
      Write-Host ("  " + $_.Groups[1].Value)
    }
  } else {
    throw "Test suite did not pass. Summary not matched.`n$dom"
  }
} finally {
  Stop-Job $job -ErrorAction SilentlyContinue
  Remove-Job $job -ErrorAction SilentlyContinue
  Remove-Item $outFile, $errFile -ErrorAction SilentlyContinue
  Remove-Item $profileDir -Recurse -Force -ErrorAction SilentlyContinue
}
