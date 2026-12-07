# Lange Rückseite in den Karteikarten

*7.12.2026, Bildschirmfoto des Nutzers vom iPhone.*

## Fehler

- Eine Rückseite mit vier nummerierten Sätzen ragte oben aus der Karte, über
  die Beschriftung „Erklärung“ und den Stift.
- „Selbst sprechen“ lag über „Noch üben“ und „Weiß ich“.

## Ursache

Beide Kartenseiten lagen absolut in einer Karte fester Höhe (340 Punkte) und
waren mittig ausgerichtet; was länger war, quoll nach oben und unten über.
Am Telefon hob eine spätere Regel die kleinere Schrift für lange Texte auf.

## Lösung

- Beide Seiten liegen im selben Rasterfeld übereinander, die Karte ist so
  hoch wie die längere Seite; 340 Punkte bleiben die Mindesthöhe.
- Oben mehr Innenabstand (Platz für Beschriftung und Stift), am Telefon
  schmalere Ränder und 19 Punkte für lange Texte.
- CSS in `ui/stil.css`, Regel 169 in CLAUDE.md.

## Geprüft

Am Handymaß im Browser mit genau diesem Text: Text und Sprechknopf liegen in
der Karte, die Leiste darunter ist frei, nichts ragt seitlich hinaus. Nicht
am echten iPhone geprüft.
