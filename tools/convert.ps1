param([string]$SrcDir, [string]$OutDir)
# Converts the Claude Doc tab XML (pages 1-30) into theme-neutral JSON, verbatim text.
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force $OutDir | Out-Null

function Esc([string]$s) { $s.Replace('&','&amp;').Replace('<','&lt;').Replace('>','&gt;').Replace('"','&quot;') }

function Get-Inline($node) {
  $sb = New-Object System.Text.StringBuilder
  foreach ($c in $node.ChildNodes) {
    if ($c.NodeType -eq 'Text' -or $c.NodeType -eq 'Whitespace' -or $c.NodeType -eq 'SignificantWhitespace') { [void]$sb.Append((Esc $c.Value)); continue }
    switch ($c.LocalName) {
      'bold'   { [void]$sb.Append('<strong>' + (Get-Inline $c) + '</strong>') }
      'italic' { [void]$sb.Append('<em>' + (Get-Inline $c) + '</em>') }
      'code'   { [void]$sb.Append('<code>' + (Get-Inline $c) + '</code>') }
      'link'   { [void]$sb.Append('<a href="' + (Esc $c.href) + '">' + (Get-Inline $c) + '</a>') }
      default  { [void]$sb.Append((Get-Inline $c)) }
    }
  }
  $sb.ToString()
}

# Paragraph -> label + html of the rest
function Split-Label($p) {
  $first = $p.SelectSingleNode('./text[1]')
  $b = if ($first) { $first.SelectSingleNode('./bold') } else { $null }
  if ($b -and ($b.InnerText.Trim().EndsWith(':') -or $b.InnerText.Trim() -match '^Table\b')) {
    $label = $b.InnerText.Trim().TrimEnd(':').Trim()
    $rest = ''
    $skip = $true
    foreach ($t in $p.ChildNodes) { if ($skip) { $skip = $false; continue }; $rest += (Get-Inline $t) }
    return @{ label = $label; html = $rest.Trim() }
  }
  return @{ label = $null; html = (Get-Inline $p).Trim() }
}

function Get-ListItems($list) {
  @($list.SelectNodes('./listItem') | ForEach-Object { (Get-Inline $_.SelectSingleNode('./paragraph')).Trim() })
}

function Get-Table($t) {
  $rows = @($t.SelectNodes('./row'))
  $header = @(); $body = @()
  foreach ($r in $rows) {
    $cells = @($r.SelectNodes('./cell'))
    $vals = @($cells | ForEach-Object { (($_.SelectNodes('./paragraph') | ForEach-Object { Get-Inline $_ }) -join ' ').Trim() })
    if ($cells[0].header -eq 'true') { $header = $vals } else { $body += ,$vals }
  }
  @{ header = $header; rows = $body }
}

function Get-Sources([string]$html) {
  $out = @()
  foreach ($m in [regex]::Matches($html, '<a href="([^"]+)">(.*?)</a>')) {
    $out += [ordered]@{ label = [System.Net.WebUtility]::HtmlDecode($m.Groups[2].Value); url = [System.Net.WebUtility]::HtmlDecode($m.Groups[1].Value) }
  }
  # plain-text "Label: https://..." entries separated by " · "
  $plain = [regex]::Replace($html, '<a href="[^"]+">.*?</a>', '')
  foreach ($part in ($plain -split ' · ')) {
    $pt = [System.Net.WebUtility]::HtmlDecode($part).Trim()
    $um = [regex]::Match($pt, '^(.*?):?\s*(https?://\S+)$')
    if ($um.Success) { $out += [ordered]@{ label = $um.Groups[1].Value.Trim().TrimEnd(':'); url = $um.Groups[2].Value } }
    elseif ($pt -and $pt -notmatch '^[\s·,;]*$') { $out += [ordered]@{ label = $pt; url = $null } }
  }
  ,$out
}

$pages = @()
foreach ($f in '01-inhalte-1-10', '02-inhalte-11-19', '03-inhalte-20-30') {
  [xml]$x = Get-Content (Join-Path $SrcDir "$f.xml") -Raw -Encoding UTF8
  $cur = $null; $pending = $null
  foreach ($n in $x.doc.ChildNodes) {
    if ($n.LocalName -eq 'paragraph' -and $n.heading -eq '2') {
      $m = [regex]::Match($n.InnerText, '^(\d+)\.\s*(\S+)')
      $cur = [ordered]@{ num = [int]$m.Groups[1].Value; slug = (($n.InnerText.Trim() -split '\s+')[-1]); blocks = @() }
      $pages += $cur; $pending = $null; continue
    }
    if (-not $cur) { continue }
    if ($n.LocalName -eq 'paragraph') {
      $s = Split-Label $n
      $blk = [ordered]@{ label = $s.label; html = $s.html }
      $cur.blocks += $blk; $pending = $blk
    } elseif ($n.LocalName -eq 'list') {
      $items = Get-ListItems $n
      if ($pending -and -not $pending.Contains('items')) { $pending.items = $items } else { $cur.blocks += [ordered]@{ label = $null; html = ''; items = $items } }
    } elseif ($n.LocalName -eq 'table') {
      $tb = Get-Table $n
      if ($pending -and -not $pending.Contains('table')) { $pending.table = $tb } else { $cur.blocks += [ordered]@{ label = $null; html = ''; table = $tb } }
    }
  }
}

foreach ($p in $pages) {
  $o = [ordered]@{ num = $p.num; slug = $p.slug }
  $tables = @(); $extras = @()
  foreach ($b in $p.blocks) {
    switch -regex ($b.label) {
      '^Title tag$'          { $o.title = [System.Net.WebUtility]::HtmlDecode($b.html); break }
      '^H1$'                 { $o.h1 = [System.Net.WebUtility]::HtmlDecode($b.html); break }
      '^Meta description$'   { $o.metaDescription = [System.Net.WebUtility]::HtmlDecode($b.html); break }
      '^Tagline$'            { $o.tagline = $b.html; break }
      '^Featured statistic$' { $o.featured = $b.html; break }
      '^Short answer$'       { $o.shortAnswer = $b.html; break }
      '^Key stats$'          { if ($b.items) { $o.keyStats = $b.items } else { $o.keyStats = @($b.html -split ' · ' | ForEach-Object { $_.Trim() }) }; break }
      '^Table'               { $tables += [ordered]@{ caption = ($b.label -replace '^Table( \d+)?:\s*', ''); note = $b.html; header = $b.table.header; rows = $b.table.rows }; break }
      '^Plain words$'        { $o.plainWords = $b.html; break }
      '^FAQ$'                { $o.faq = @($b.items | ForEach-Object { $i = $_.IndexOf('? '); if ($i -gt 0) { [ordered]@{ q = $_.Substring(0, $i + 1); a = $_.Substring($i + 2) } } else { [ordered]@{ q = $_; a = '' } } }); break }
      '^Sources$'            { $o.sources = Get-Sources $b.html; break }
      default                { $extras += $b }
    }
  }
  $o.tables = $tables
  $o.extras = $extras
  $name = if ($p.slug -eq '/') { 'home' } else { $p.slug.TrimStart('/') }
  ($o | ConvertTo-Json -Depth 20) | Out-File -FilePath (Join-Path $OutDir "$name.json") -Encoding utf8
  "{0,2} {1,-42} tables={2} faq={3} src={4} extras={5}" -f $p.num, $p.slug, $tables.Count, $(if($o.faq){@($o.faq).Count}else{0}), $(if($o.sources){@($o.sources).Count}else{0}), $extras.Count
}
