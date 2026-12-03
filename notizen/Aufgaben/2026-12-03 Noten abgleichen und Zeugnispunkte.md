# Noten abgleichen und Zeugnispunkte

Stand: 3.12.2026 · erledigt

## Wünsche

1. „Kann es sein, dass Noten nicht geräteübergreifend übernommen werden? Die
   am Handy eingetragenen wurden nicht gespeichert.“
2. Steht ein Fach auf ,5, zählt die höhere Zahl: 12,5 sind 13 Punkte im
   Zeugnis. Den eigentlichen Schnitt trotzdem sehen können, einstellbar.

## Ursache (1)

Ein Fach eines Halbjahres ist **ein** Datensatz mit allen Leistungen. Beim
Abgleich gewann bisher der jüngere Datensatz als Ganzes. Wer am Handy eine
Note eintrug und am PC danach irgendetwas am selben Fach änderte (oder das
Handy schickte erst später, weil iOS die App beim Schließen sofort anhält),
verlor die Note vom Handy.

Zweite mögliche Ursache, nicht im Code, sondern in der Bedienung: Im
**Probe-Modus** landen neue Noten nur im Gerät (localStorage) und werden nie
abgeglichen. Der Hinweis dazu steht oben auf der Punkte-Seite.

## Umgesetzt

- `notenMischen` (core/abgleich.js): je Leistung zusammenführen; jede trägt
  `geaendert`, Gelöschtes steht in `entfernt`. Abweichendes Ergebnis wird
  neu gestempelt und geht wieder hinaus. CLAUDE.md 148.
- `zeugnisPunkte` (core/noten.js): ab ,5 aufgerundet; alle Schnitte rechnen
  damit. Anzeige „Beides / Gerundet / Genau“ unten auf der Punkte-Seite,
  Vorgabe „Beides“ (13 P · genau 12,5). CLAUDE.md 149.

## Grenzen

- Noten, die vor dieser Fassung schon verloren gingen, kommen nicht zurück:
  Sie sind nie in der Cloud angekommen oder wurden dort überschrieben.
  Vielleicht stehen sie noch in einer Tagessicherung oder Sicherungsdatei.
- Löschungen von vor dieser Fassung tragen keinen Vermerk; eine so gelöschte
  Leistung kann beim Mischen vom anderen Gerät zurückkommen.
- Beide Geräte brauchen die neue Fassung, sonst überschreibt das alte nach
  der alten Regel.

## Nachtrag: Schnitte auch genau

Wunsch: „Dass der Schnitt über alles sich, wenn ich ‚genau‘ anhabe, daran
anpasst.“ Jetzt folgen „Schnitt über alles“, „Umgerechnet“, der Schnitt des
Halbjahres und die Zahlen an den Halbjahresknöpfen der Wahl:

- Beides: 11,5 P · genau 11,3
- Gerundet: 11,5 P (aus Zeugnispunkten)
- Genau: 11,3 P (aus den ungerundeten Fachschnitten, hier 11,25)

Eine Nachkommastelle reicht (Nutzer: zwei braucht es nicht). Abi-Hochrechnung und Ziele rechnen
weiter mit den Zeugnispunkten, weil es so zählt.
