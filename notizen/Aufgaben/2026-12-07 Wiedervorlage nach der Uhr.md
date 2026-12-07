# Wiedervorlage nach der Uhr

*7.12.2026, Wunsch des Nutzers: Im Abrufen und in den Karteikarten dauert es
zu lange, bis falsch Beantwortetes wiederkommt; es soll sich mehr an die
Zeit halten.*

## Ursache

Wiederkommen wurde nur in Karten gezählt. Mit der Maßnahme M5 („Spätere
Wiedervorlage“, eingeschaltet) frühestens nach 8, höchstens nach 10 Karten.
Bei langen Antworten (Lesen, Bewerten) sind das mehrere Minuten.

## Lösung

Eine Uhr zusätzlich zur Kartenzahl:

| | Zeit | mindestens dazwischen |
|---|---|---|
| mit M5 (Vorgabe) | 60 s | 3 Karten |
| ohne M5 | 40 s | 2 Karten |

Nach jeder Bewertung wird geprüft, ob ein falscher Eintrag seine Zeit
erreicht hat; dann kommt er als nächste Karte. Sonst bleibt es bei der
Kartenzahl (spätester Zeitpunkt). Gilt nur für die Reihenfolge der Sitzung,
die Termine plant weiter FSRS. „Langsam, aber richtig“ bleibt bei der
Kartenzahl.

Wo: `zeitlichVorziehen` und `ZEIT_*` in `core/wiedervorlage.js`, Aufruf in
`modes/Abrufen.jsx` und `modes/Karteikarten.jsx`, Hilfe-Frage
„wiedervorlage“.

## Abwägung

M5 stützt sich darauf, dass längere Abstände nach einem Fehler das Behalten
über Tage verbessern. Eine Minute mit mindestens drei Karten dazwischen ist
noch echter Abstand (nicht sofort wiederholen), aber deutlich kürzer als
vorher bei langen Karten. Die Werte stehen an einer Stelle und lassen sich
leicht verschieben.

## Geprüft

- 2 neue Prüfungen in `test/wiedervorlage.test.js`.
- Im Browser mit vorgestellter Uhr: Karteikarte falsch, drei richtig, nach
  61 s kam die falsche als nächste (vorher erst nach 8–10 Karten).
