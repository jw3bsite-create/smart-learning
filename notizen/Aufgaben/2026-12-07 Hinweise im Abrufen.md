# Hinweise im Abrufen

*7.12.2026, Wunsch des Nutzers: beim Abrufen Hinweise einblenden können,
aber erst nach 10 Sekunden. In den Karteikarten weiterhin wie bisher.*

## Was gebaut wurde

- Hat eine Karte einen Hinweis, erscheint im Abrufen unter der Frage nach
  zehn Sekunden „Hinweis zeigen“. Gezählt wird nur Zeit, in der die Seite
  sichtbar ist. Bei einer Wiedervorlage beginnt die Uhr neu.
- Wer ihn öffnet, bekommt einen Vermerk an der Antwort
  (`reviews.mitHinweis`), und „Leicht“ fällt weg („Mit Hinweis kein
  Leicht.“). Nach dem Aufdecken steht „Hinweis (genutzt)“.
- Karteikarten unverändert: Hinweis sofort per Knopf.
- Wo: `core/ablauf.js` (`hinweisFrei`, `HINWEIS_NACH_MS`),
  `core/kernpunkte.js` (`leichtErlaubt`), `core/model.js`/`bestand.js`
  (Vermerk), `modes/Abrufen.jsx`.

## Leitsatz

Ein Hinweis erleichtert das Abrufen. Darum erst nach einem eigenen Versuch
von zehn Sekunden, und die Antwort wird als „mit Hinweis“ gekennzeichnet,
damit Auswertung und spätere Planer-Anpassung das unterscheiden können.
Ob Antworten mit Hinweis ganz aus Kalibrierung oder Planer herausgenommen
werden sollen, ist offen.

## Geprüft

- `test/hinweis.test.js` (2) und eine Prüfung in `test/kernpunkte.test.js`.
- Im Browser am Handymaß: nach 3 s kein Knopf, nach 12 s da; nach dem
  Öffnen keine Note „Leicht“, Vermerk in der Antwort gespeichert.
