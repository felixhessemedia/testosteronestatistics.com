param([string]$Root = (Split-Path $PSScriptRoot -Parent))
# Builds data/site.json (categories, nav, related links per linking rules), public/sitemap.xml, public/robots.txt, data/sources.json.
$ErrorActionPreference = 'Stop'
$domain = 'https://testosteronestatistics.com'
$pages = Get-ChildItem "$Root\data\pages" -Filter *.json | ForEach-Object { Get-Content $_.FullName -Raw -Encoding UTF8 | ConvertFrom-Json } | Sort-Object num
$bySlug = @{}; foreach ($p in $pages) { $bySlug[$p.slug] = $p }

$cats = [ordered]@{
  'Levels and ranges'          = 2..6
  'Check your level'           = 7..10
  'Age and time'               = 11..14
  'Prevalence'                 = 15..17
  'Comparisons'                = 18..19
  'Lifestyle and supplements'  = 20..27
  'TRT'                        = 28..30
}
$catOf = @{}; foreach ($k in $cats.Keys) { foreach ($n in $cats[$k]) { $catOf[$n] = $k } }
$slugOf = @{}; foreach ($p in $pages) { $slugOf[$p.num] = $p.slug }
$calc = '/testosterone-calculator'; $byAge = '/testosterone-levels-by-age'; $boosters = '/do-testosterone-boosters-work'; $lowT = '/low-testosterone-levels'

$related = [ordered]@{}
foreach ($p in $pages | Where-Object { $_.num -ge 2 }) {
  $n = $p.num; $list = New-Object System.Collections.Generic.List[string]
  function Add-R($s) { if ($s -and $s -ne $p.slug -and $s -ne $calc -and -not $list.Contains($s) -and $list.Count -lt 5) { $list.Add($s) } }
  if ($n -in 3, 4, 8, 9, 10) { Add-R $byAge }
  if ($n -ge 20 -and $n -le 27) { Add-R $boosters; foreach ($m in 20..27) { Add-R $slugOf[$m] } }
  if ($n -ge 28) { Add-R $lowT; foreach ($m in 28..30) { Add-R $slugOf[$m] } }
  foreach ($m in $cats[$catOf[$n]]) { Add-R $slugOf[$m] }
  foreach ($m in 2..30) { if ($list.Count -ge 4) { break }; Add-R $slugOf[$m] }
  $related[$p.slug] = [ordered]@{ category = $catOf[$n]; related = @($list); calculator = $calc; clusterLinks = $(if ($n -ge 20 -and $n -le 27) { @(20..27 | Where-Object { $_ -ne $n } | ForEach-Object { $slugOf[$_] }) } elseif ($n -ge 28) { @(28..30 | Where-Object { $_ -ne $n } | ForEach-Object { $slugOf[$_] }) } else { @() }); firstParagraphLink = $(if ($n -in 3, 4, 8, 9, 10) { $byAge } else { $null }) }
}

$site = [ordered]@{
  domain = 'testosteronestatistics.com'; name = 'Testosterone Statistics'; key = 'testosterone'; topic = 'testosterone levels'
  word = @('testosterone', 'statistics', '.com')
  advice = 'Information only, not medical advice.'
  nav = @(@{ label = 'Home'; href = '/' }, @{ label = 'Statistics library'; href = '/#library' }, @{ label = 'Testosterone calculator'; href = $calc }, @{ label = 'Sources'; href = '/sources' })
  categories = @($cats.Keys | ForEach-Object { [ordered]@{ name = $_; pages = @($cats[$_] | ForEach-Object { $slugOf[$_] }) } })
  partnerSites = @('penisstatistics.com', 'sexstatisticshub.com', 'onlyfansstatistics.com')
  publisher = 'Felix Hesse Media'
  extraPages = @('/sources', '/about', '/contact', '/privacy', '/terms', '/legal-notice')
  library = @($pages | Where-Object { $_.num -ge 2 } | ForEach-Object { [ordered]@{ slug = $_.slug; h1 = $_.h1; category = $catOf[$_.num]; teaser = $_.metaDescription } })
  pages = $related
}
[IO.File]::WriteAllText("$Root\data\site.json", ($site | ConvertTo-Json -Depth 10), [Text.UTF8Encoding]::new($false))

# Aggregated sources for /sources (dedupe by URL), each with its full citation from data/source-meta.json
# (authors, year, title, journal, DOI/PMID, type, accessed, check note; owner rule 2026-12-15)
$meta = Get-Content "$Root\data\source-meta.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$src = [ordered]@{}
foreach ($p in $pages) { foreach ($s in @($p.sources)) { if (-not $s.url) { continue }; if (-not $src.Contains($s.url)) { $e = [ordered]@{ label = $s.label; url = $s.url }; $m = $meta.($s.url); if ($m) { foreach ($k in $m.PSObject.Properties) { $e[$k.Name] = [string]$k.Value } } else { Write-Warning "no citation in data/source-meta.json: $($s.label)" }; $e['usedOn'] = @(); $src[$s.url] = $e }; $src[$s.url].usedOn += $p.slug } }
[IO.File]::WriteAllText("$Root\data\sources.json", (@($src.Values) | ConvertTo-Json -Depth 5), [Text.UTF8Encoding]::new($false))

# sitemap + robots
New-Item -ItemType Directory -Force "$Root\public" | Out-Null
$today = Get-Date -Format 'yyyy-MM-dd'
$urls = @($pages | ForEach-Object { $_.slug }) + $site.extraPages
$sb = New-Object System.Text.StringBuilder
[void]$sb.AppendLine('<?xml version="1.0" encoding="UTF-8"?>')
[void]$sb.AppendLine('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
foreach ($u in $urls) { $loc = if ($u -eq '/') { "$domain/" } else { "$domain$u" }; [void]$sb.AppendLine("  <url><loc>$loc</loc><lastmod>$today</lastmod></url>") }
[void]$sb.AppendLine('</urlset>')
[IO.File]::WriteAllText("$Root\public\sitemap.xml", $sb.ToString(), [Text.UTF8Encoding]::new($false))
[IO.File]::WriteAllText("$Root\public\robots.txt", "User-agent: *`nAllow: /`n`nSitemap: $domain/sitemap.xml`n", [Text.UTF8Encoding]::new($false))

"urls in sitemap: $($urls.Count); sources: $($src.Count); library cards: $($site.library.Count)"
foreach ($k in $related.Keys) { "{0,-42} {1}" -f $k, ($related[$k].related -join ', ') }
