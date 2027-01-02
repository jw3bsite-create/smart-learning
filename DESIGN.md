# Gestaltung von Anchor

Seit dem 23.12.2026, nach den Vorlagen des Nutzers. Dunkel, edel, ruhig, eine Sache im
Mittelpunkt. Getrennt wird durch Abstand und Fläche, nicht durch Rahmen.

Die Werte stehen einmal im Code: `src/ui/stil/grund.css` (Veränderliche, Schrift, Maße,
Bewegung), `src/core/aussehen.js` (Farben und was sich einstellen lässt),
`src/ui/stil/bausteine.css` (alles, was auf mehr als einer Seite steht). Je Bereich gibt es
daneben ein Stilblatt, für den PC `pc.css`. **Kein Stilblatt nennt sonst eine Farbe, und keine
Komponente nennt im `style` eine Größe, die ein Baustein schon hat.**

## Farben (220, 221)

Zwölf Rollen, gerechnet aus vier Wahlen (Grund, Akzent, Schriftfarbe, hell oder dunkel) und zwei
Reglern:

| Rolle | wofür |
|---|---|
| `--grund` | die Seite |
| `--flaeche` | worauf man arbeitet: Pillen, Kacheln, Felder |
| `--leiste` | was darüber schwebt: Leiste, Blätter, Menüs |
| `--gewaehlt` | das Gewählte darin |
| `--linie` | Trennlinien, leere Balken |
| `--text`, `--neben` | Schrift, Nebentext |
| `--akzent`, `--auf-akzent` | gefüllte Fläche und die Schrift darauf |
| `--akzent-text` | Akzent als Schrift, Zeichen, Fokus. Nie `color: var(--akzent)` |
| `--rot`, `--auf-rot` | Verschenktes und Warnungen, sonst nichts |

- Text steht bei jeder Wahl mindestens 4,5 zu 1, auch mit ganz aufgezogenen Reglern: `lesbar`
  rückt nach, `test/aussehen.test.js` prüft alle Wahlen. `--neben` ist gegen Grund, Fläche und
  Leiste gerechnet, **nicht gegen `--gewaehlt`**: Dort steht der volle Textton.
- Farbe trägt nie allein eine Aussage; daneben stehen Wort, Haken oder Zeichen.
- Eine gefüllte Akzentfläche je Seite: das Wichtigste.

**Fachfarben (224).** Der Nutzer wählt frei; `fachToene` macht daraus dunkle Fläche, helle
Schrift darauf und dunkle Schrift für hellen Grund, je mit geprüftem Kontrast. Ein Element bekommt
`className="fach"` und `style={fachStil(farbe)}` und nutzt dann `--f`, `--f-text`, `--f-ton`,
`--f-seite`. „Nur farbige Schrift“ nimmt die Fläche weg und lässt einen Ring.

## Schrift

Bedienung in Hanken Grotesk, Titel und große Zahlen in Newsreader, die Frage in der gewählten
Fragenschrift. Alles liegt im Bau, nichts kommt aus dem Netz. Größen nur als `--s13` bis `--s46`,
sie wachsen mit „Klein, Normal, Groß“ (`--gr`), die Frage eigens (`--fr`).

| Stufe | wofür |
|---|---|
| `--s46` | Titel einer Hauptseite (h1) |
| `--s32` | Titel im Blatt, Abschnitt (h2) |
| `--s25`, `--s21` | große Zeilen, Namen auf Karten |
| `--s18`, `--s19` | Überschrift einer Liste, Hauptknopf |
| `--s17`, `--s16` | Lesetext, nie kleiner |
| `--s13`, `--s15` | nur Leiste und Beschriftung an Linien |

Lange Fragen schrumpfen bis zu einer Grenze (`ui/Frage.jsx`), danach scrollt die Seite. Lösungen ab
vier gezeichneten Zeilen stehen links bündig und etwas kleiner, der Block bleibt in der Mitte. Fragen
nur, wenn sie in der Größe einer Lösung so lang wären; sonst stünde fast jede links.
Abgeschnitten wird nichts. `tabular-nums` nur in Spalten.

## Maße

Textrand 26 Punkte, Knöpfe und Pillen 20, Kacheln und Leiste 14. Hauptknopf 66 hoch,
Nebenknopf 56, Symboltaste 48, Zeile im Blatt 56; keine Tippfläche unter 44. Kopf 100
Punkte. Am Rechner Lesebreite 720, ab 1100 Punkten die Seitenleiste (273), ab 1280 Liste und Offenes nebeneinander.

## Die Linien (225)

Das Erkennungszeichen: je Karte eine Linie von oben, je länger, desto fester sitzt sie
(`core/lote.js`, `ui/Lote.jsx`, `ui/Linienfeld.jsx`). Die berührte Linie wird weiß und trägt
einen kleinen Anker. Dieselbe Sprache nutzen Termin, Balken in den Übungen, Punkte und
Lernzeit. Daneben steht die Aussage immer auch als Text.

Alle Linien eines Stapels sind **ein** Bild (`linienPfade`, ein SVG mit zwei Pfaden), und bewegt
wird höchstens dieses: beim ersten Öffnen und wenn sie seither anders hängen. In Listen stehen
sie still. Einzeln bewegt waren es auf „Stapel“ über vierhundert Bewegungen zugleich, und der
Wechsel dorthin lief mit 11 Bildern in der Sekunde.

Am Ende einer Runde fährt die Ansicht an den Linien hinab bis zur festesten, dort hängt der
Anker, darunter schwimmt der Fisch (`core/tauchgang.js`, `ui/abrufen/Tauchgang.jsx`). **Das Wasser
hat eigene Farben** (`WASSER`): Es gehört zur Zeichnung und bleibt auch bei heller
Farbwahl dunkel. Schrift und Knöpfe darauf nehmen die gewohnten Rollen, die der Tauchgang für alles
in ihm neu setzt (`wasserRollen`); der Akzent bleibt der gewählte, im Ton für dunklen Grund. Was außerhalb davon hängt (Blätter), folgt weiter der Farbwahl.
Am Ziel stehen Fisch und Tiere ganz im freien Wasser über der Meldung, nie hinter einer Zahl oder im
dunklen Rand. Findet eines keinen Platz, fehlt es (`tiere`).

Die Lerntage stehen als Strichliste mit Anker da (`ui/Ankerliste.jsx`), gezeichnet wie mit dem Stift.
Der Anker hängt links immer gleich hoch: Heute noch offen ist er aus und alles gedämpft, zählt der Tag, leuchtet er. Dazwischen gibt es
nichts, auch nicht je nach Länge. Nur diese Striche sind leicht unregelmäßig, alle anderen Linien
der App bleiben gerade. Die Fläche ist überall gleich groß.
Ein Tipp darauf öffnet das Logbuch (`ui/Logbuch.jsx`) mit dem Anglerfisch und seinem Licht.

Unter Wasser (Logbuch, „Was sitzt“) ist es bei jeder Farbwahl dunkel: Schrift dort nur in
`--wasser-text` und `--wasser-neben`, die Farben der Schichten stehen bei der Zeichnung.

## Bewegung (226)

- Drei Dauern: `--kurz` (Zustand), `--gleiten` (etwas wandert), `--schieben` (Seiten). Alle rechnen
  mit `--wechsel`; „Ruhige Oberfläche“ und `prefers-reduced-motion` setzen es auf 0. Wer im
  Skript bewegt, fragt `bewegt()` aus `ui/uebergang.js`.
- Ein Stapel oder Fach geht auf, indem seine Karte zur Seite wächst; Unterseiten schieben sich
  herein (Regel 228).
- Was dem Finger folgt (Markierung, berührte Linie, zugezogene Seite), sitzt genau unter ihm und
  zeichnet sich gleich bei der Bewegung, ohne Übergang (Regel 257).
- Fach, Stapel und Blatt lassen sich nach unten zuziehen (Regel 258). Der Griff, ein Strich von
  44 × 5 oben in der Mitte, zeigt es; ihre Ecken werden mit dem Weg rund, höchstens 36.
- Losgelassenes läuft federnd mit dem Tempo des Fingers aus, Aufgehendes lässt sich unterwegs
  umdrehen (Regel 263). Knöpfe werden unter dem Finger eine Spur kleiner, beim Abrufen nicht.
- **Seitenleiste** (`Seitenleiste.jsx`, `seitenleiste.css`), ab 1100 Punkten: Fläche zwischen `--flaeche` und
  `--grund`, rechts ein feiner Strich. Breit 273, schmal 77 oder ganz weg (308). Einträge 46 hoch mit Radius 15, Fächer
  40, Text bei 64; unten „Fortsetzen“ als ruhige Fläche und Abrufen, 54 hoch mit Radius 17. Gewählt ist genau ein Eintrag:
  volle Fläche, Zeichen in `--akzent-text`, auf dem Strich 24 Punkte Akzent auf gleicher Höhe, alles gleitet zusammen in
  0,24 Sekunden. Unter der Maus keine Fläche, nur Zeichen (12 %) und Wort (5 %) eine Spur größer und hell (309). Der Anker
  hängt an einer Schnur von der Oberkante des Knopfs und gibt der Maus eine Spur nach (291). Fächer hängen an ihrer
  Linie, je fester, desto tiefer, ohne Zahl.
- Die Leiste unten, am Handy und im schmalen Fenster, ist deckend; aus Glas nur auf Wunsch (`glasleiste`, `data-glas`). Ihre Schrift
  steht dann im vollen Textton und bleibt auch über Weiß und Mint über 7 : 1.
- Beim Lernen bewegt sich nichts im Hintergrund. Die nächste Frage blendet sanft ein und wird
  nicht größer. Die Lösung der nächsten Karte blitzt nie auf.
- Bewegt werden nur `transform` und `opacity`. Alles andere (`left`, `height`, `top`) lässt den
  Browser je Bild neu rechnen. Was seinen Platz wechselt, springt und gleitet nach
  (`ui/gleiten.js`).
- Nachgemessen wird vierfach gebremst: Seitenwechsel mit `test-oberflaeche/fluessig.mjs`,
  Fingerbewegungen mit `gesten.mjs`.
- Eine `animation` steht immer mit ihrem Namen in einer Angabe (Regel 237).

## Bausteine

In React: `ui/basis.jsx` (`Knopf`, `SymbolKnopf`, `Liste`, `Zeile`, `Pillen`, `Regler`, `Dialog`,
`Menue`, `WahlBlatt`, `HakenZeile`, `Leer`, `FachPunkt`, `Stern`), dazu `ui/Seite.jsx` (Kopf und
Rahmen), `ui/Balken.jsx`, `ui/Lote.jsx`, `ui/Frage.jsx`, `ui/Kurzmeldung.jsx` und für Übungen
`ui/ueben/*`. Neues wird daraus gebaut. Fehlt etwas, das zweimal gebraucht wird, wird es ein
Baustein.

- **Zeile:** Name, höchstens eine graue Zeile, rechts eine Zahl oder ein Pfeil. Erklärungen
  stehen hinter „?“.
- **Blatt** (`Dialog`): fragt oder bietet etwas an, am Telefon von unten, am PC mittig. Seltenes
  steht im „···“.
- **Auswahlleiste** (`Pillen`): eins von wenigen, die Markierung gleitet und zeigt, was gilt.
- **Antworten** (`Antworten`): keine Markierung, nichts vorausgewählt. Sie erscheint unter dem
  Finger, Loslassen wählt, Wegziehen bricht ab (Regel 256).
- **Leere Orte** sagen freundlich, was hier einmal steht, und bieten den nächsten Schritt.
- **Löschen und Weglegen** geschehen sofort und lassen sich zurücknehmen (`Kurzmeldung`).
  Gefragt wird nur, was sich nicht zurücknehmen lässt.

## Prüfen

Bilder bei 390 × 844 und 1440 × 900 neben die Vorlage, dazu 360 Punkte, „Groß“, eine helle
Farbwahl und lange Namen (`fotos.mjs --breite=360 --gross --schwierig`). Der Klicktest `seiten`
misst, ob etwas über den Rand ragt.
