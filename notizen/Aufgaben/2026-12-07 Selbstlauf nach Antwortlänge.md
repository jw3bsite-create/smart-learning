# Selbstlauf nach Antwortlänge (Karteikarten)

*7.12.2026, Wunsch des Nutzers: Karteikarten sollen automatisch durchlaufen
und sich je nach Länge der Rückseite unterschiedlich schnell aufdecken — das
zwingt zu schnellem Abrufen.*

## Vorher

Den Selbstlauf gab es schon (Uhr oben rechts), aber mit festen Zeiten:
2,2 s bis zum Umdrehen, 2,6 s bis zur nächsten Karte — für „Hund“ zu lang,
für einen Kant-Satz zu kurz.

## Jetzt

| | Formel (Normal) | Grenzen |
|---|---|---|
| Denkzeit (Vorderseite) | 1,5 s + 0,35 s je Wort der Antwort | 1,5–9 s |
| Lesezeit (Rückseite) | 1,2 s + 0,22 s je Wort | 1,5–9 s |

- Wörter aus dem Klartext (Formeln als Klartext); ein Wort über 9 Zeichen
  zählt mehrfach.
- Tempo: Ruhig ×1,5, Normal ×1, Zügig ×0,65 — gemerkt je Gerät.
- Ein Balken über der Karte leert sich bis zum Aufdecken (Akzentfarbe), dann
  bis zur nächsten Karte (blass). Daneben die Sekunden.
- Hält an, solange die App im Hintergrund ist.
- Bewerten geht jederzeit (Knöpfe, Wischen, Pfeile).

## Leitsatz-Prüfung

Karteikarten sind Übung (`practice`), Termine bleiben unberührt. Die
Zeitgrenze erzwingt den Abruf statt ihn zu erleichtern. Eine von selbst
umgedrehte Karte wird ohne Erinnerungszeit verbucht: Die Denkzeit ist keine
Messung, sie würde sonst die Mediane der Wiedervorlage verfälschen.

## Geprüft

- `test/selbstlauf.test.js` (3 Prüfungen).
- Im Browser am Handymaß:
  - Die angezeigten Zeiten (9,0 s Denkzeit, 6,5 s Lesezeit) stimmen mit dem Ablauf überein.
  - Nach einer selbst umgedrehten Karte wird die Antwort ohne Erinnerungszeit verbucht.

## Mögliche nächste Schritte

- Messen, ob „Noch üben“ nach Selbst-Umdrehen häufiger ist als nach eigenem
  Umdrehen (ein Hinweis, ob das Tempo passt).
