param([string]$Root = (Split-Path $PSScriptRoot -Parent))
# Splits each key stat into value + label (template stat-pill), words unchanged. Max 4 pills per page.
$ErrorActionPreference = 'Stop'
$rx = '^(?<v>(?:minus |about |up to )?\d[\d,.]*(?: to \d[\d,.]*)?(?:%| ng/dL| million| times)?):?\s+(?<l>.+)$'
foreach ($f in Get-ChildItem "$Root\data\pages" -Filter *.json) {
  $p = Get-Content $f.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
  if (-not $p.keyStats) { continue }
  $pills = @()
  foreach ($k in $p.keyStats) {
    $m = [regex]::Match($k, $rx)
    if ($m.Success) { $pills += [ordered]@{ value = $m.Groups['v'].Value; label = $m.Groups['l'].Value } }
    else { $pills += [ordered]@{ value = $null; label = $k } }
  }
  # Prefer pills with a number; keep at most four, in original order
  $withNum = @($pills | Where-Object { $_.value }); $keep = if ($withNum.Count -ge 4) { $withNum[0..3] } else { @($pills | Select-Object -First 4) }
  $p | Add-Member -NotePropertyName pills -NotePropertyValue $keep -Force
  [IO.File]::WriteAllText($f.FullName, ($p | ConvertTo-Json -Depth 20), [Text.UTF8Encoding]::new($false))
  "== $($p.num)"; $keep | ForEach-Object { "   [{0}] {1}" -f $_.value, $_.label }
}
