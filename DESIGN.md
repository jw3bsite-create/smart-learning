# Gestaltung von Anchor – die Stufen

Seit dem 15.12.2026. Ziel: ruhig und einheitlich, erkennbar Anchor. Jede Größe,
Rundung, jeder Abstand, Schatten und jede Dauer nimmt eine der Stufen aus
`src/ui/stil.css` (Block `:root, [data-design]`). Sie rechnen aus den
Einstellungen unter „Aussehen“, darum wirken Schriftgröße, Dichte, Rundung und
„Ruhig“ überall — auch in der Vorschau, die eigene Werte trägt.

## Schrift: 7 Stufen aus `--schriftgroesse`

| Stufe | Faktor | bei 15 px | wofür |
|---|---|---|---|
| `--s-1` | 0,8, mind. 12 px | 12 | Marken, Achsen, Zähler, Tastenhinweise |
| `--s-2` | 0,867, mind. 12 px | 13 | `.klein`, Beschriftungen |
| `--s-3` | 1 | 15 | Fließtext, Zeilen, Leisten |
| `--s-4` | 1,133 | 17 | h3, Kacheltitel, große Knöpfe |
| `--s-5` | 1,4 | 21 | h2, lange Kartentexte |
| `--s-6` | 1,733 | 26 | Fragetext, h1 am Telefon, große Zahlen |
| `--s-7` | 2 | 30 | h1, Kartentext |

Nichts unter 12 px. Ausnahmen: Eingabefelder `max(16px, var(--s-…))`, sonst
zoomt das iPhone hinein; `--s-zahl` (3,5 ×) für die eine Ergebniszahl am
Ende einer Runde; em-Werte bei Formeln, Hoch- und Tiefzahlen.

## Rundung: 4 Stufen aus `--rund`

`--r-1` 0,3 × Kleinteile unter 40 px (Sinnbilder, Punkte, Balken, Tastenhinweise)
· `--r-2` 0,7 × Knöpfe, Felder, Zeilen · `--r-3` 1 × Kacheln, Menüs, Leisten
· `--r-4` 1,3 × Karteikarte, Dialog, Frageblock.
Kreise `50%` und Pillen `999px` bleiben. Ausnahmen: das Logo (Markenzeichen)
und Bildmasken (sonst lägen ihre Ecken frei); 1–2 px als Feinheit.

## Abstände: 4, 8, 12, 16, 24, 32 px × `--dichte`

`--a-1` … `--a-6`. Klassen `oben-N` / `unten-N` nehmen dieselben Stufen.
1–2 px nur für Feinheiten innerhalb eines Elements. Ausnahmen: Platz für
Leisten (Navigierleiste, Knopfzone, `env(safe-area-…)`), Einrückung neben
einem Symbol (Suchfeld), vergrößerte Tippflächen per Polster und Gegenrand.

## Schatten: 2 Ebenen

`--schatten-kachel` liegt auf (Karteikarte, Vorschaukarte, +-Knopf, Kachel
beim Darüberfahren). `--schatten-fenster` schwebt (Dialog, Menü, Leisten,
Hinweisfenster, Gezogenes, Knopfzone). Ringe (`0 0 0 Npx`) für Fokus und
Auswahl sind keine Schatten und nehmen `--akzent-rand`, nie eine feste Farbe.

## Bewegung: 3 Dauern aus `--wechsel`

`--dauer-1` (0,12 s) Farbe, Rand, kleine Rückmeldung · `--dauer-2` (0,24 s)
Einblenden, Seitenwechsel · `--dauer-3` (0,48 s) Balken, Flug, Hüpfen.
Schleifen als Vielfache von `--dauer-3`. „Ruhig“ setzt `--wechsel` auf 0 und
schaltet damit alles ab. Ausnahmen: Selbstlauf-Balken und Tippschutz (Zeit
ist dort Inhalt), Tonwelle (folgt dem Pegel).

## Was fest bleibt

Farbton je Funktion, Grün/Gelb/Rot als Bedeutung, Kontrast ≥ 4,5 : 1 für
kleine Schrift, Felder am Telefon ≥ 16 px, Tippflächen am Telefon 44 px
(nie kleiner als vorher), alle Schlüssel unter „Aussehen“.

## Neue Regeln schreiben

Erst eine Stufe suchen. Passt keine, ist es meist keine neue Stufe, sondern
eine Ausnahme: dann mit kurzem Kommentar, warum. Im JSX gilt dasselbe:
`style={{ gap: "var(--a-2)" }}`, nie `gap: 8`.
Zählen: Skript in `notizen/Skripte/2026-12-15 Stufen zählen.md`.
