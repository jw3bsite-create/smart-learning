# Tiefe – Schritt 2 (Teil A, Startseite, Abrufen)

Stand: 17.12.2026, Zweig `claude/tiefe`. Wartet auf das Ja des Nutzers.

## Gebaut

- Erscheinungsbild **Tiefe** an erster Stelle, mit Farbsatz je Stufe (hell, dunkel, tief).
  Vorgabe bleibt Anchor grün. Die alten und die eigenen Bilder bleiben unverändert.
- Schriften **Schibsted Grotesk** (Bedienung) und **Literata** (Karten) sind mitgeliefert und offline verfügbar.
  Sie stehen auch in der Schriftauswahl. Zusammen etwa 180 kB, Lizenz OFL.
- Rangordnung in allen Bildern:
  - Überschriften stehen in der Bedienschrift.
  - Der Akzent ist kein Rahmen mehr.
  - Listen sind Zeilen mit Trennlinie.
  - Der aktive Reiter ist neutral.
  - „Abrufen“ ist durch die Größe hervorgehoben.
  - Ein Punkt ersetzt „99+“.
- Startseite: Datum, Frage, Zahlenzeile, Weitermachen als Liste, ein Vorschlag, Abi-Ziel als eine Zeile.
- Abrufen und Karteikarten: Kreuz, feiner Balken, Zähler und Menü. Keine Logo-Leiste mehr.
- Die Einschätzung ist neutral. Farbe erscheint erst beim Tippen.
- Der runde Plus-Knopf ist weg. Erstellen steht oben rechts auf Fächer und Fach; Alt+E bleibt.

## Umgezogen

| Was | Wohin |
|---|---|
| Nächste Prüfungen, zuletzt gelernte Fächer, anstehende Karten, Reaktionsgleichung | Fächer (unten) |
| Zuletzt erstellte Stapel | Stapel |
| Lernvorschläge | Fortschritt |
| Strähne, Begrüßung | entfallen auf Start (Strähne weiter unter Fortschritt) |

## Befund Überschriften-Schrift

Überschriften standen in der **Kartenschrift**. In „Hellblau“ ist das Tahoma, und das iPhone hat kein Tahoma.
Darum fiel die Schrift auf Verdana zurück. Mit dem Schalter „Minimal“ hat das nichts zu tun.

## Abweichungen vom Auftrag

- Ecken: Die App kennt einen Grundwert mit vier Stufen. Tiefe nimmt 20, daraus ergeben sich etwa 8, 13, 20 und 28.
- Buchstabenabstand: Dafür gibt es keinen Regler. Er bleibt 0.
- Der Sicherungs-Tag ließ sich nicht hochladen (403). Er liegt nur lokal.

## Schwächste Stellen nach diesem Schritt

1. Im Abrufen steht über der Frage kursiv „Woher diese Frage kommt, siehst du gleich“ mit drei Symbolen. Das ist unruhig.
2. Die Fächerseite hat noch Kasten-in-Kasten (Zielbehaltung, Tageslage, Fachkacheln). Das ist der nächste Schritt.
3. Lange Namen in den Erscheinungsbild-Kacheln brechen auf zwei Zeilen um, zum Beispiel „Anchor grün“. Sie sind lesbar, aber nicht schön.

## Nächste Schritte (nach Ja)

1. Fächer und Stapel mit Tiefenprofil
2. Punkte und Menü „Mehr“
3. Rest und PC
4. DESIGN.md
