# Runs the importer tests in headless Edge or Chrome and prints the result.
# Usage, from the repo folder:  powershell -File tests\run.ps1
# No browser on the PATH is needed. Opening tests\test.html in any browser shows the same results.

$candidates = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
)
$browser = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) {
    Write-Output 'Edge or Chrome was not found. Open tests\test.html in a browser instead.'
    exit 2
}

$page = 'file:///' + ((Resolve-Path (Join-Path $PSScriptRoot 'test.html')).Path -replace '\\', '/')
$userDir = Join-Path $env:TEMP 'battle-slate-test-browser'
$domFile = Join-Path $env:TEMP 'battle-slate-test-dom.html'
$errFile = Join-Path $env:TEMP 'battle-slate-test-err.txt'
# The browser is a windowed program, so its output has to be redirected to a file to be read.
$browserArgs = @('--headless=new', '--disable-gpu', '--no-first-run', "--user-data-dir=`"$userDir`"", '--virtual-time-budget=8000', '--dump-dom', "`"$page`"")
Start-Process -FilePath $browser -ArgumentList $browserArgs -RedirectStandardOutput $domFile -RedirectStandardError $errFile -Wait
$dom = if (Test-Path $domFile) { Get-Content -Raw -Encoding UTF8 $domFile } else { '' }

if ($dom -notmatch 'RESULT: (\d+) passed, (\d+) failed') {
    Write-Output 'The test page did not report a result.'
    exit 2
}
$failed = [int]$Matches[2]
Write-Output $Matches[0]
if ($failed -gt 0) {
    # Print each failing check with the got/want lines that follow it.
    $out = [regex]::Match($dom, '(?s)<pre id="out">(.*?)</pre>').Groups[1].Value -replace '<[^>]+>', ''
    $out = [System.Net.WebUtility]::HtmlDecode($out)
    $show = $false
    foreach ($line in ($out -split "`n")) {
        if ($line -match '^(FAIL|CRASH)') { $show = $true } elseif ($line -match '^PASS') { $show = $false }
        if ($show) { Write-Output $line }
    }
    exit 1
}
exit 0
