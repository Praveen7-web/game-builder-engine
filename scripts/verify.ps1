param(
  [string[]]$GameFiles = @(),
  [string]$V3File = "",
  [string]$V4File = ""
)

$ErrorActionPreference = "Stop"
$script:Failed = $false

function Test-HtmlScripts {
  param([string]$FilePath)

  if (-not (Test-Path -LiteralPath $FilePath)) {
    Write-Host "[FAIL] File not found: $FilePath" -ForegroundColor Red
    $script:Failed = $true
    return
  }

  $html = Get-Content -LiteralPath $FilePath -Raw -Encoding UTF8
  $matches = [regex]::Matches($html, '(?is)<script\b[^>]*>(.*?)</script>')
  if ($matches.Count -eq 0) {
    Write-Host "[WARN] No <script> blocks found in $FilePath" -ForegroundColor Yellow
    return
  }

  $idx = 0
  foreach ($m in $matches) {
    $idx++
    $code = $m.Groups[1].Value
    if ([string]::IsNullOrWhiteSpace($code)) { continue }
    $tmp = [System.IO.Path]::Combine([System.IO.Path]::GetTempPath(), "gbe-check-$idx-$PID.js")
    try {
      [System.IO.File]::WriteAllText($tmp, $code, [System.Text.Encoding]::UTF8)
      node --check $tmp
      if ($LASTEXITCODE -ne 0) {
        Write-Host "[FAIL] Syntax error in $FilePath (script block #$idx)" -ForegroundColor Red
        $script:Failed = $true
      } else {
        Write-Host "[PASS] Syntax OK: $FilePath (script block #$idx)" -ForegroundColor Green
      }
    } finally {
      if (Test-Path -LiteralPath $tmp) {
        Remove-Item -LiteralPath $tmp -Force
      }
    }
  }
}

function Get-GameTraits {
  param([string]$FilePath)
  $text = Get-Content -LiteralPath $FilePath -Raw -Encoding UTF8

  $seedMatches = [regex]::Matches($text, '(?i)\b(?:SEED|seed)\s*[:=]\s*([0-9]+|0x[0-9a-fA-F]+)')
  $seeds = @($seedMatches | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique | Sort-Object)

  $keyMatches = [regex]::Matches($text, 'gbe:[a-z0-9-]+:(?:best|muted|pvp):v1')
  $keys = @($keyMatches | ForEach-Object { $_.Value } | Select-Object -Unique | Sort-Object)

  $hasSendState = [regex]::IsMatch($text, '\bsendState\b')
  $hasOnRemoteState = [regex]::IsMatch($text, '\bonRemoteState\b')
  $mathRandomCount = ([regex]::Matches($text, '\bMath\.random\s*\(')).Count

  return [PSCustomObject]@{
    Seeds            = $seeds
    StorageKeys      = $keys
    HasSendState     = $hasSendState
    HasOnRemoteState = $hasOnRemoteState
    MathRandomCount  = $mathRandomCount
  }
}

Write-Host "== Game Builder Desk Local Verification ==" -ForegroundColor Cyan

# 1. Syntax-check api/generate.js
$apiFile = Join-Path $PSScriptRoot "..\api\generate.js"
if (Test-Path -LiteralPath $apiFile) {
  node --check $apiFile
  if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] Syntax error in api/generate.js" -ForegroundColor Red
    $script:Failed = $true
  } else {
    Write-Host "[PASS] Syntax OK: api/generate.js" -ForegroundColor Green
  }
} else {
  Write-Host "[FAIL] api/generate.js not found" -ForegroundColor Red
  $script:Failed = $true
}

# 2. Syntax-check any specified HTML game files
foreach ($file in $GameFiles) {
  Test-HtmlScripts -FilePath $file
}

# 3. Compare V3 and V4 traits if both are supplied
if ($V3File -and $V4File) {
  if (-not (Test-Path -LiteralPath $V3File) -or -not (Test-Path -LiteralPath $V4File)) {
    Write-Host "[FAIL] Both -V3File and -V4File must exist." -ForegroundColor Red
    $script:Failed = $true
  } else {
    $v3 = Get-GameTraits -FilePath $V3File
    $v4 = Get-GameTraits -FilePath $V4File

    Write-Host "`n-- Comparing V3 vs V4 --" -ForegroundColor Cyan

    $seed3 = ($v3.Seeds -join ", ")
    $seed4 = ($v4.Seeds -join ", ")
    if ($seed3 -eq $seed4 -and $seed3 -ne "") {
      Write-Host "[PASS] Fixed seed matches: $seed3" -ForegroundColor Green
    } else {
      Write-Host "[WARN] Fixed seed differs (V3: [$seed3] | V4: [$seed4])" -ForegroundColor Yellow
    }

    $missingKeys = @($v3.StorageKeys | Where-Object { $_ -notin $v4.StorageKeys })
    if ($missingKeys.Count -eq 0) {
      Write-Host "[PASS] V3 storage keys preserved in V4: $($v3.StorageKeys -join ', ')" -ForegroundColor Green
    } else {
      Write-Host "[FAIL] V3 storage keys missing in V4: $($missingKeys -join ', ')" -ForegroundColor Red
      $script:Failed = $true
    }

    $v4NetOk = $v4.HasSendState -and $v4.HasOnRemoteState
    $v3NetOk = $v3.HasSendState -and $v3.HasOnRemoteState
    if ($v3NetOk -and $v4NetOk) {
      Write-Host "[PASS] Network placeholders present in both V3 and V4 (sendState, onRemoteState)" -ForegroundColor Green
    } else {
      Write-Host "[WARN] Network placeholders (V3 sendState=$($v3.HasSendState), onRemoteState=$($v3.HasOnRemoteState) | V4 sendState=$($v4.HasSendState), onRemoteState=$($v4.HasOnRemoteState))" -ForegroundColor Yellow
    }

    Write-Host "[INFO] Math.random() count — V3: $($v3.MathRandomCount) | V4: $($v4.MathRandomCount)" -ForegroundColor Gray
    if ($v4.MathRandomCount -gt 0) {
      Write-Host "[WARN] V4 uses Math.random() ($($v4.MathRandomCount) occurrence(s))" -ForegroundColor Yellow
    }
  }
}

if ($script:Failed) {
  exit 1
}
Write-Host "`nAll checks completed successfully." -ForegroundColor Green
exit 0

