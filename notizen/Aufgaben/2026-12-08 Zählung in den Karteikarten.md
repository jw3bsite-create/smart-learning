# Zählung in den Karteikarten

*8.12.2026, gemeldet vom Nutzer: Eine Karte zweimal nach links gewischt
(nicht gewusst), beim dritten Mal nach rechts (gewusst) — trotzdem standen
die zwei „nicht gewusst“ weiter im Stapel.*

## Ursache

Die Zeile unter der Karte („10 richtig · 2 falsch“) zählte jeden Versuch.
Die Runde selbst war richtig: Nach dem „Weiß ich“ kam die Karte nicht mehr.

## Lösung

`standJeKarte` in `core/wiedervorlage.js`: je Karte zählt ihre letzte
Antwort. Zweimal falsch, dann richtig = eine richtige Karte, 0 falsch.
Die Fehlerzahl am Ende der Runde zählt weiter Versuche („2 Fehler“), der
Prozentwert dort weiter nur erste Versuche.

## Geprüft

- Prüfung in `test/wiedervorlage.test.js`.
- Im Browser nachgespielt: nach falsch, falsch, gewusst steht
  „7 richtig · 0 falsch“.
