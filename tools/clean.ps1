param([string]$RawDir, [string]$OutDir)
# Applies the owner's rules for open items ([...] placeholders) and writes publishable page JSON + a log.
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force $OutDir | Out-Null
$br = '\s*\[[^\]]+\]'
$log = New-Object System.Collections.Generic.List[string]

foreach ($f in Get-ChildItem $RawDir -Filter *.json) {
  $p = Get-Content $f.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
  $id = "$($p.num) $($p.slug)"

  # Key stats: drop any item that still carries an open placeholder.
  # Page 21: the mean differences have no unit in the abstract -> drop all unit-less mean-difference items.
  if ($p.keyStats) {
    $keep = @()
    foreach ($k in $p.keyStats) {
      if ($k -match $br) { $log.Add("$id | keyStat dropped: $k"); continue }
      if ($p.num -eq 21 -and $k -match 'higher by|lower by') { $log.Add("$id | keyStat dropped (unit missing, same meta-analysis): $k"); continue }
      $keep += $k
    }
    $p.keyStats = $keep
  }

  # FAQ: answer that is only a placeholder -> drop item; trailing placeholder -> strip it.
  if ($p.faq) {
    $keep = @()
    foreach ($q in $p.faq) {
      $a = ($q.a -replace $br, '').Trim()
      if (-not $a) { $log.Add("$id | FAQ dropped: $($q.q)"); continue }
      if ($a -ne $q.a) { $log.Add("$id | FAQ placeholder stripped: $($q.q)") }
      $q.a = $a; $keep += $q
    }
    $p.faq = $keep
  }

  # Tables: strip placeholders inside cells.
  foreach ($t in @($p.tables)) {
    foreach ($row in @($t.rows)) {
      for ($i = 0; $i -lt $row.Count; $i++) {
        if ($row[$i] -match $br) { $log.Add("$id | table cell placeholder stripped: $($row[$i])"); $row[$i] = ($row[$i] -replace $br, '').Trim() }
      }
    }
  }

  # Sources: page 26 -> link Antonio 2021 directly (owner instruction); other placeholders dropped.
  if ($p.sources) {
    $keep = @()
    foreach ($s in $p.sources) {
      if ($s.label -match '^\[Antonio 2021, PMID 33557850') { $keep += [pscustomobject]@{ label = 'Antonio 2021'; url = 'https://pubmed.ncbi.nlm.nih.gov/33557850/' }; $log.Add("$id | source linked: Antonio 2021 PMID 33557850"); continue }
      if ($s.label -match '^\[' -or -not $s.url) { $log.Add("$id | source dropped: $($s.label)"); continue }
      $keep += $s
    }
    $p.sources = $keep
  }

  # Extras: 'Open' notes are internal -> drop. Strip placeholders elsewhere.
  $keep = @()
  foreach ($e in @($p.extras)) {
    if ($e.label -eq 'Open') { $log.Add("$id | extra dropped: Open"); continue }
    if ($e.items) { $e.items = @($e.items | ForEach-Object { if ($_ -match $br) { $log.Add("$id | extra item placeholder stripped") }; ($_ -replace $br, '').Trim() }) }
    if ($e.html -match $br) { $log.Add("$id | extra html placeholder stripped"); $e.html = ($e.html -replace $br, '').Trim() }
    $keep += $e
  }
  $p.extras = $keep

  # Page 7: Vermeulen constants not verified -> free-T tool stays off.
  if ($p.num -eq 7) { $p | Add-Member -NotePropertyName freeTEnabled -NotePropertyValue $false -Force }
  # Page 29: prices need a retrieval date shown on the page; date not in the doc -> owner input.
  if ($p.num -eq 29) { $p | Add-Member -NotePropertyName pricesRetrieved -NotePropertyValue $null -Force; $log.Add("$id | pricesRetrieved date missing (owner)") }

  # Final guard: no bracket placeholder may remain anywhere.
  $json = $p | ConvertTo-Json -Depth 20
  foreach ($m in [regex]::Matches($json, '\[[A-Za-z][^\]\[\r\n"]{8,}\]')) { $log.Add("$id | REMAINING placeholder: $($m.Value)") }
  [IO.File]::WriteAllText((Join-Path $OutDir $f.Name), $json, [Text.UTF8Encoding]::new($false))
}
$log | Sort-Object { [int]($_ -split ' ')[0] }
