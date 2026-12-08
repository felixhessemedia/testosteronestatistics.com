param([string]$Root = (Split-Path $PSScriptRoot -Parent))
# Extracts chart series strictly from page tables (no new numbers) into data/charts/<id>.json.
$ErrorActionPreference = 'Stop'
$specs = Get-Content "$Root\tools\chart-specs.json" -Raw -Encoding UTF8 | ConvertFrom-Json
New-Item -ItemType Directory -Force "$Root\data\charts" | Out-Null
$num = '(\d{1,3}(?:,\d{3})*(?:\.\d+)?)'

function Parse-Cell([string]$s) {
  $m = [regex]::Match($s, "^\D*?$num\s*(?:%|ng/dL|pg/mL)?\s*to\s*$num")
  if ($m.Success) { return @{ low = [double]($m.Groups[1].Value -replace ',', ''); high = [double]($m.Groups[2].Value -replace ',', ''); raw = $s } }
  $m = [regex]::Match($s, $num)
  if ($m.Success) { $v = [double]($m.Groups[1].Value -replace ',', ''); return @{ low = $v; high = $v; value = $v; raw = $s } }
  return $null
}

$errors = @()
foreach ($c in $specs) {
  $p = Get-Content "$Root\data\pages\$($c.page).json" -Raw -Encoding UTF8 | ConvertFrom-Json
  $t = @($p.tables)[$c.table]
  $labels = @($t.rows | ForEach-Object { $r = $_; if ($c.label -is [array]) { ($c.label | ForEach-Object { $r[$_] }) -join ' – ' } else { $r[$c.label] } })
  $series = @()
  foreach ($s in $c.series) {
    $pts = @()
    for ($i = 0; $i -lt $t.rows.Count; $i++) {
      $v = Parse-Cell $t.rows[$i][$s.col]
      if (-not $v) { $errors += "$($c.id): cannot parse '$($t.rows[$i][$s.col])'"; continue }
      $pt = [ordered]@{ label = $labels[$i]; raw = $v.raw }
      if ($c.type -eq 'range') { $pt.low = $v.low; $pt.high = $v.high } else { $pt.value = $v.low }
      if ($c.marker) { $mv = Parse-Cell $t.rows[$i][$c.marker.col]; $pt.marker = $mv.low }
      $pts += $pt
    }
    $series += [ordered]@{ name = $s.name; points = $pts }
  }
  # Source line must name sources listed on the page
  $pageSrc = @($p.sources | ForEach-Object { $_.label }) -join ' | '
  $src = @($c.source)
  if ($src.Count -eq 0) { $src = @($p.sources | ForEach-Object { $_.label }) }
  foreach ($s in $src) { if ($pageSrc -notlike "*$s*" -and $t.caption -notlike "*$s*") { $errors += "$($c.id): source '$s' not on page" } }
  $out = [ordered]@{ id = $c.id; page = $p.slug; type = $c.type; title = $c.title; unit = $c.unit; tableCaption = $t.caption; sourceLine = 'Source: ' + ($src -join ', '); series = $series }
  if ($c.marker) { $out.markerName = $c.marker.name }
  [IO.File]::WriteAllText("$Root\data\charts\$($c.id).json", ($out | ConvertTo-Json -Depth 10), [Text.UTF8Encoding]::new($false))
  "{0,-30} {1,-10} {2}" -f $c.id, $c.type, (($series | ForEach-Object { $_.name + ': ' + (($_.points | ForEach-Object { if ($null -ne $_.value) { $_.value } else { "$($_.low)-$($_.high)" } }) -join ', ') }) -join ' ; ')
}
if ($errors) { "ERRORS:"; $errors }
