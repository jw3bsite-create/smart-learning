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

## Rangordnung (seit 17.12.2026, gilt in jedem Erscheinungsbild)

Alle Werte kommen aus dem gewählten Erscheinungsbild (`core/gestaltung.js`,
`anwenden`). **Neue Bauteile holen Farbe, Schrift, Rundung, Abstand und Dauer
immer aus diesen Variablen**, nie als feste Zahl, sonst wirken die Regler
unter „Aussehen“ dort nicht.

**Farbe**
- Je Seite höchstens **eine** gefüllte Taste (`Knopf art="voll"`): der Abruf
  oder sein nächster Schritt. Alles andere ist neutral.
- Die Akzentfarbe ist Fläche (`--akzent`), Schrift (`--akzent-text`) und Rand
  (`--akzent-rand`), aber kein Schmuckrahmen. Ränder in Akzent nur für Fokus
  und Auswahl (`.gewaehlt`).
- Der aktive Reiter sieht überall gleich aus (neutral). „Abrufen“ hebt sich
  durch Form und Größe ab.
- Fachfarben sind ein kleiner Punkt neben dem Namen (`FachPunkt`).
- Die Selbsteinschätzung ist neutral, ihre Farbe zeigt sich erst beim Tippen.
- Farbe trägt nie allein eine Bedeutung: Text, Symbol oder Lage stehen dabei.
- „Fällig“ in `--gelb`, „sitzt“ in `--gruen`, Fehler in `--rot`.

**Größe**
- Je Seite genau ein größtes Element (Abrufen: die Frage; Punkte: die Zahl).
- `tabular-nums` (`.zahlen`) **nur in Spalten**: in Fließtext bekommt sonst
  auch das Komma Ziffernbreite („3 fällig , 8 neu“).
- Lange Titel (`titelKlasse` in `ui/basis.jsx`) stehen am Telefon in eigener
  Zeile und eine Stufe kleiner; `hyphens: auto` mit `lang="de"`.

**Form**
- Kein Kasten im Kasten. Listen sind Zeilen mit Trennlinie (`.liste` +
  `.listenzeile`), keine Stapel aus Einzelkarten. Eine Karte bekommt nur das
  Wichtigste der Seite (Lernsnack, Abruffrage).
- Flächen unterscheiden sich durch Helligkeit (`--grund`, `--grund-2`,
  `--grund-3`), Ränder nur an Feldern, Fokus und Auswahl.
- Tippflächen mindestens 44 × 44 Punkte.
- Aktionen auf einzelnen Einträgen öffnen per Tipp (Fenster mit Liste),
  Löschen steht abgesetzt (`.abgesetzt`) und ist widerrufbar.

**Bewegung**
- Die einzige inszenierte Bewegung ist das Sinken und Steigen im
  Tiefenprofil (≈ 450 ms, `--dauer-3`). Sonst nur Rückmeldung beim Drücken
  und Seitenwechsel; `prefers-reduced-motion` und „Ruhig“ schalten ab.

**Das Tiefenprofil** (`core/tiefenprofil.js`, `ui/Tiefenprofil.jsx`)
- Groß auf Fach- und Stapelseite, klein (`TiefenStreifen`, drei Schichten:
  fällig, im Aufbau, gefestigt) in Listen. Immer mit `ProfilZeile` als
  Klartext daneben.

**Am Rechner**
- Inhalt höchstens `--lesebreite` (720 px). Ab 1200 px mit feinem Zeiger
  stehen bei Fächern und Stapeln Liste und Detail nebeneinander
  (`ListeUndDetail` in `App.jsx`); in der Liste ist die Haupttaste neutral.

## Bausteine (seit 17.12.2026)

Leitbild: Eine Fläche bekommt nur, womit man gerade arbeitet. Alles andere ist
eine schlichte Liste, überall gleich gebaut. Je Seite eine Hauptsache und eine
gefüllte Taste.

1. **Fläche** (`Flaeche`, `.flaeche`): ohne Rahmen, `--grund-2`, `--r-4`. Nur
   für Karte, Zielbalken und die aktuelle Karte bei „Weitermachen“.
2. **Liste** (`Liste` + `Zeile` in `ui/basis.jsx`): feine Trennlinien. Je
   Zeile ein Name, höchstens eine graue Zeile (`unter`, endet mit „…“), rechts
   ein Wert (`wert`), dazu `vorn` (Punkt, Sinnbild) und `pfeil`. Auch die
   aufklappbaren Gruppen unter „Aussehen“ sind solche Zeilen.
3. **Pille** (`Pillen`, `.pille`, `aria-pressed`): nur zum Wählen und Filtern.
4. **Balken**: eine Höhe (`--balken`, 6 px; `BALKEN_PX` in `ui/Ziele.jsx`
   muss passen), Rundung 999 px. Nie eine Höhe im `style`.
5. **Gefüllte Taste** (`Knopf art="voll"`): höchstens eine je Seite.
6. **Graue Texte**: höchstens eine Zeile je Eintrag. Erklärungen hinter „?“.
   Anzahl und Fälligkeit bleiben stehen.
