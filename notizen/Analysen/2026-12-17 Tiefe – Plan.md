# Anchor neu gestalten: „Tiefe“, Plan

Stand 17.12.2026. Auftrag des Nutzers: Teil A (Erscheinungsbild „Tiefe“) und
Teil B (Rangordnung auf allen Seiten, in jedem Erscheinungsbild).
Sicherung: Tag `sicherung-2026-12-17-vor-tiefe` (nur lokal, der Server nimmt
den Tag gerade nicht an), Zweig `claude/tiefe`.

## Wie Erscheinungsbilder heute funktionieren

- Ein Bild sind die Schlüssel von `STANDARD_GESTALTUNG` (`core/gestaltung.js`):
  design (hell, dunkel, tief, system), akzent, grundton, Schriften, Größe,
  Zeilenhöhe, Dichte, Rundung, Kartenhöhe, ruhig, Sinnbilder, Erklärungen
  („Minimal“), Logo.
- `anwenden` schreibt daraus CSS-Veränderliche an das Wurzelelement. Grund,
  Fläche, Schrift, Grün und Rot je Stufe stehen fest in `stil.css`
  (`:root[data-design=…]`). Ein Bild kann sie bisher nicht ändern; der
  Grundton leitet nur Grund und Flächen ab.
- Die Stufen (Schrift, Rundung, Abstand, Schatten, Dauer) rechnen seit dem
  15.12. aus den Reglern (DESIGN.md, `test/stufen.test.js`).

## Was daran vorbei fest steht

- **Überschriften nehmen die Kartenschrift** (`h1, h2, h3 { font-family:
  var(--schrift-karten) }` und rund 20 weitere Stellen). Das ist der
  Schriftwechsel aus der Diagnose: Je nach Seite steht ein Titel in einem
  `h`-Element (Kartenschrift) oder in einem `strong` (Bedienschrift). In
  „Anchor grün“ ist die Kartenschrift Tahoma. Die gibt es am iPhone nicht,
  also springt Verdana bzw. Geneva ein. Mit „Minimal“ hat das nichts zu tun;
  dort fallen nur Erklärtexte weg. Abhilfe: Überschriften und Bedienung
  bekommen die Bedienschrift, nur Lernstoff die Kartenschrift.
- Feste Farben im Code: die Farbtöne je Funktion (`--ton-*`), Grün, Gelb und
  Rot als Bedeutung, ein paar `rgba(91,139,255,…)`. Alle anderen Werte kommen
  aus den Stufen.
- Die Akzentfarbe dient als Rahmen an rund 40 Stellen (Lernsnack, Vorschau,
  offene Klappe, Darüberfahren, Reiter …).

## Teil A

Neuer Schlüssel `farbsatz` (Vorgabe `null`) plus Tabelle `FARBSAETZE.tiefe`
mit eigenen Werten für dunkel, hell und tief. Ältere und eigene Bilder haben
den Schlüssel nicht, laufen also wie bisher. Ein ganzes Bild ohne Farbsatz
nimmt ihn beim Wählen weg, hell, dunkel oder tief allein lassen ihn stehen.
Ändert man den Akzent, bleibt die eigene Farbe in allen Stufen erhalten.
Die Schriften Schibsted Grotesk und Literata liegen der App bei (nur Latein
und Griechisch, rund 180 kB, im Offline-Vorrat) und stehen auch in der
Schriftauswahl. Rundung 20: Damit sind Tasten und Felder 14 px, die Hauptkarte
26 px. Drei getrennte Rundungswerte gibt es nicht, und ein vierter Regler
bliebe in den alten Bildern ohne Sinn. Einen Regler für den Buchstabenabstand
hat die App nicht, die 0 ist also schon erfüllt.

## Was wohin umzieht (Teil B)

| Bisher | Neu |
|---|---|
| Plus-Knopf unten rechts | Plus oben rechts auf Fächer und Stapel, Alt+E bleibt |
| „Guten Morgen“ | entfällt, das Datum bleibt klein |
| Abi-Ziel ganz oben | eine Zeile unter „Weitermachen“ |
| Strähne in der Heute-Zeile | Fortschritt (Flamme dort) |
| Zuletzt gelernte Fächer, Nächste Prüfungen, Anstehende Karten, Reaktionsgleichung | Seite Fächer, unten |
| Zuletzt erstellte Stapel | Seite Stapel, unten |
| Vorschläge (bis zu drei) | Start: höchstens einer; alle unter Fortschritt |
| Weitermachen mit Reitern und Vorschau | Liste mit vollen Namen; ein Tipp setzt an der Stelle fort |
| Logo-Leiste und Titel im Abrufen | Schließen, Fortschritt, Menü |
| 99+ an „Abrufen“ | ein Punkt in der Farbe für „fällig“ |

## Wo ich anderer Meinung bin

1. **Das Tiefenprofil auf der Startseite?** Nein, der Auftrag sieht es dort
   auch nicht vor. Die Startseite bleibt eine Frage.
2. **„Mehr anzeigen“ auf der Startseite**: Am 16.12. wolltest du ausdrücklich
   keine Klappe mehr. Darum ziehen die Teile auf ihre Seiten, statt hinter
   eine Klappe zu wandern.
3. **Meteor** steht im Auftrag unter „Weitere Übungen“. Der Modus besteht und
   bleibt dort; gestrichen war nur der neue Meteor-Vorschlag aus der Liste.
4. Regel 81 (Logo-Leiste in den Modi) und 107 (Plus als einziger
   Erstellen-Weg) fallen mit diesem Auftrag weg; ich trage das in CLAUDE.md
   nach.
