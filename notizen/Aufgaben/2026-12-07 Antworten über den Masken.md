# Antworten über den Masken

*7.12.2026, Wunsch des Nutzers: beim Abfragen über jeder maskierten Stelle
die Antwort hinschreiben.*

## Was gebaut wurde

- Im Abrufen liegt vor dem Aufdecken über jeder Maske des Fragebilds ein
  Eingabefeld (16 Punkte, ohne Autokorrektur). Bei mehreren Masken zeigt der
  Platzhalter die Nummer.
- Nach dem Aufdecken hebt sich die Maske, das Getippte steht als Marke über
  seiner Stelle. Unter „Deine Antwort“ steht es zusammengefasst
  („1: Paris · 2: Rom“).
- Es zählt als Eingabe (nicht „im Kopf“), bewertet wird weiter selbst.
- Wo: `Bild` in `ui/basis.jsx`, `modes/Abrufen.jsx`, `maskenAntwort` in
  `core/masken.js` (mit Prüfung), CSS `.maske-feld`, `.maske-getippt`.

## Leitsatz

Die Felder erzwingen das Abrufen an genau der Stelle, statt es zu
erleichtern; die Note leitet sich nie aus dem Getippten ab.

## Geprüft

Am Handymaß im Browser: zwei Masken, beide beschrieben, aufgedeckt und
verglichen. Nicht am echten iPhone geprüft.
