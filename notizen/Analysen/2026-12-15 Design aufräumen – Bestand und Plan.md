# Design aufräumen – Bestand und Plan (15.12.2026)

Auftrag des Nutzers: Anchor ruhiger und einheitlicher, erkennbar Anchor, kein
neuer Stil, keine neuen Funktionen. Phase 0 = sichern und planen, Phase 1 =
Werte vereinheitlichen, Phase 2 = Startseite (erst nach Entscheidung).

## Sicherung

- Tag `sicherung-2026-12-15-vor-design-aufraeumen` (= Stand von main, 3945d7e)
- Zweig `claude/design-aufraeumen`
- Vorher-Bilder (Beispieldaten, nie echte Daten): 8 Seiten × Handy 390 / PC 1366
  × dunkel (Anchor grün), hell, Nacht, Groß — liegen nur im Scratchpad.
- Tippflächen am Handy gemessen (Vergleichswert für Phase 1): kein Eingabefeld
  unter 16 px; Flächen unter 44 px Höhe je Seite: Start 9, Fächer 13, Fach 8,
  Stapel 33, Karteikarten 10, Abrufen 4, Einstellungen 8, Aussehen 8.

## Nachgezählt (stil.css, ohne Kommentare)

Gezählt werden verschiedene Schreibweisen je Eigenschaft (em/rem/calc mit).

| | verschiedene Werte | Angaben |
|---|---|---|
| Schriftgrößen | 30 | 100 |
| Eckenrundungen | 35 | 134 |
| Abstände (padding, margin, gap) | 149 | 440 |
| Schatten (ohne Ringe 0 0 0 Npx: 9) | 16 | 33 |
| Bewegung (transition, animation) | 49 | 71 |

In den 71 JSX-Dateien, 750 `style={{ }}`: 57 feste Schriftgrößen (18 Werte),
16 Rundungen (8), 468 Abstände (65 Werte), 1 feste Dauer.
Meiste Abstände: Einstellungen 47, Gestaltung 36, Abrufen 23, Noten 22.

## Stufen (Plan Phase 1)

**Schrift** aus `--schriftgroesse` (Faktor), nichts unter 12 px:

| Stufe | Faktor | bei 14 (Anchor grün) | bei 15 | bei 18 (Groß) | nimmt heute |
|---|---|---|---|---|---|
| `--s-1` | 0,8, mind. 12 | 12 | 12 | 14,4 | 10, 11, 12 px |
| `--s-2` | 0,867, mind. 12 | 12,1 | 13 | 15,6 | 13 px |
| `--s-3` | 1 | 14 | 15 | 18 | 14, 15 px, 0,92rem |
| `--s-4` | 1,133 | 15,9 | 17 | 20,4 | 16 (außer Felder), 17, 18, 19 px |
| `--s-5` | 1,4 | 19,6 | 21 | 25,2 | 20–23 px, 1,25–1,4rem |
| `--s-6` | 1,733 | 24,3 | 26 | 31,2 | 24, 26 px; Handy-Kartentext 23 |
| `--s-7` | 2 | 28 | 30 | 36 | 28, 30 px |

Ausnahmen: Eingabefelder `max(16px, …)` (iPhone-Zoom); Ergebniszahlen am Ende
einer Runde (48–58 px) als `--s-zahl` (3,5 ×); em-Werte (Formeln, Hoch- und
Tiefzahlen, Klammern) bleiben relativ.

**Rundung** aus `--rund` (bei Anchor grün 24 px):
`--r-1` 0,3 (Kleinteile unter 40 px: Sinnbilder, Punkte, Balken, Masken,
Tastenhinweise) · `--r-2` 0,7 (Knöpfe, Felder, Zeilen) · `--r-3` 1 (Kacheln,
Menüs, Leisten) · `--r-4` 1,3 (Karteikarte, Dialog, Frageblock). Kreise 50 %,
Pillen 999px bleiben. Ausnahme: das Logo (Markenzeichen, fest).

**Abstände** 4, 8, 12, 16, 24, 32 × `--dichte` (`--a-1` … `--a-6`), gerundet
zur nächsten Stufe, bei Gleichstand nach oben (6 → 8, 10 → 12, 14 → 16,
20 → 24, 28 → 32). 1–3 px nur als Feinheit in einem Element. Platzhalter für
Leisten (90 px, Sicherheitsabstände `env()`) bleiben.

**Schatten**: `--schatten-kachel` (Karteikarte, Vorschaukarte, +-Knopf,
Kachel beim Darüberfahren) und `--schatten-fenster` (Dialog, Menü, Leisten,
Hinweisfenster, Gezogenes). Ausnahme: Knopfzone, Fenster-Schatten nach oben.

**Bewegung** aus `--wechsel`: `--dauer-1` ×1, `--dauer-2` ×2, `--dauer-3` ×4.
Schleifen (Flackern, Pulsen) als Vielfache von `--dauer-3`, damit „Ruhig“
sie abschaltet. Ausnahmen: Selbstlauf-Balken und Tippschutz (Zeit ist dort
Inhalt), Tonwelle (folgt dem Pegel).

## Dabei gefunden

- `.feld:focus` und Meteor leuchten fest im alten Blau (#5b8bff), auch bei
  Anchor grün.
- `.maske` hat `calc(var(--wechsel) * 0.25s)` — ungültig (Zeit × Zeit), die
  Masken blenden darum gar nicht.
- Dichte wirkt heute nur an vier Stellen; die Einstellung „Eng / Luftig“
  ändert fast nichts.
