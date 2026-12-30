# Testosterone Statistics

Englische Statistik-Website zu Testosteron: Startseite, 41 Seiten (darunter ein Rechner für freies Testosteron), 157 Quellen mit Prüfvermerk, 53 Diagramme.
Online unter https://testosteronestatistics.com. **Jeder Commit auf `main` geht sofort dorthin.**

## Korrekturrunde vom 23. bis 30.12.2026 veröffentlichen

Der fertige und geprüfte Stand liegt auf dem Zweig `korrektur-2026-12-23`.

1. **Übernehmen:** auf GitHub „Compare & pull request“ für diesen Zweig, dann „Merge“. Vercel baut und prüft von selbst. Den Zweig danach bitte nicht löschen: Er bleibt der eine Arbeitszweig dieser Site.
2. **Commit-Status ansehen:** grüner Haken = online. Rotes Kreuz mit „Deployment rate limited“: Vercel nimmt im jetzigen Tarif nur 100 Deploys am Tag für alle Sites zusammen an. Dann etwa eine Viertelstunde später in Vercel „Redeploy“ drücken, sonst bleibt die alte Fassung online.
3. **Kurz nachsehen:** `/testosterone-calculator` mit 531 ng/dL und SHBG 40 muss 99.9 pg/mL zeigen.

Was sich geändert hat, steht auf der Startseite unter den Updates und in `data/updates.json`.

## Danach

1. **Google Search Console und Bing Webmaster Tools:** Sitemap `https://testosteronestatistics.com/sitemap.xml` einreichen und für diese Seiten die Indexierung anfragen: `/testosterone-calculator` (beste Chance: „free testosterone calculator“, Schwierigkeit 9), `/trt-side-effects`, `/normal-testosterone-levels`, `/testosterone-levels-by-age`, `/low-testosterone-levels`, `/high-testosterone-in-women`.
2. **Vercel:** `testosteronestatistics.vercel.app` auf die Domain umleiten. Die Site ist dort ein zweites Mal erreichbar (die Seiten nennen die Domain schon als Hauptadresse).
3. **Postfächer:** Impressum, Kontakt und Datenschutz nennen `info@`, `legal@` und `data@testosteronestatistics.com`. Die Domain hat eine E-Mail-Weiterleitung; ob alle drei Adressen darin eingetragen sind, bitte mit einer Testmail prüfen.
4. **Social Media:** Profiltexte und zehn erste Beiträge stehen in `SOCIAL.md`.

## Arbeiten an der Site

Es braucht nur Node, keine Pakete.

| Befehl | Zweck |
|---|---|
| `node tools/build-charts.mjs` | Diagramme aus den Tabellen der Seiten erzeugen; bricht ab, wenn eine Zahl nicht auf der Seite steht |
| `node tools/build-sources.mjs` | `data/sources.json` aus den Seiten und `data/source-meta.json` erzeugen |
| `node build.mjs --production` | Site nach `dist/` bauen |
| `node tools/check.mjs --production` | Links, Titel, Quellen, Schema und Sitemap prüfen |
| `node tools/calculator-test.mjs` | Rechner prüfen, auch gegen die Beispiele auf der Seite |
| `node tools/serve.mjs` | Vorschau auf Port 4321 |
| `tools/function-test.js` | im Browser: Menü, Suche, Knöpfe und Downloads auf allen Seiten testen (Anleitung im Kopf der Datei) |

**Eine Zahl ändern:** in `data/pages/<seite>.json` (Text, Tabelle, Kennzahl), bei einem Diagramm mit festen Punkten auch in `tools/chart-specs.json`, den Prüfvermerk der Quelle in `data/source-meta.json` ergänzen, eine Zeile in `data/updates.json`, dann die ersten fünf Befehle der Reihe nach.

**Themenbild der Startseite:** liegt in `src/infographic/` (Computer und Handy, mit `picture.json`). Seine Zahlen stehen mit Fundstelle in `IG_FIGURES` in `build.mjs`. Ändert sich eine davon, blendet der Build das Bild aus und `check.mjs` meldet einen Fehler. Dann im Netzwerk-Ordner `_network/infographic/specs/testosterone.mjs` anpassen, mit `node _network/infographic/render.mjs testosterone` neu zeichnen, die Dateien aus `_network/infographic/out/testosterone/` nach `src/infographic/` kopieren und neu bauen.

**Regeln:** keine Zahl ohne Quelle, nichts schätzen, auf jeder Seite „Information only, not medical advice“.

**Weitere Dateien:** offene Punkte in `data/open-items-log.txt`, Seiten- und Keyword-Plan in `data/keyword-plan.json`, Impressum und Datenschutz in `src/legal.json`, Vorschaubilder in `src/og/`.
