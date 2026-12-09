# Klammern {{…}} beim Einlesen

*9. Dezember 2026 · Nutzer: „Beim Einlesen von Stapeln kommen oft diese
Klammern {} — bspw. Die leichtere {{Ansprache}} der Zielgruppe … heißt
{{Zielgruppenadäquanz}}.“*

## Ursache

Eine Karte wurde nur Lückentext, wenn die Quelle es ausdrücklich sagte:

| Quelle | vorher |
|---|---|
| Stapeldatei mit `"art": "cloze"` | Lückentext |
| Stapeldatei ohne `art`, mit Rückseite | gewöhnliche Karte, Klammern sichtbar |
| Stapeldatei ohne `art`, ohne Rückseite | Fehler „hat keine Rückseite“ |
| Tabelle mit Antwortspalte | gewöhnliche Karte, Klammern sichtbar |
| Text, Quizlet, Datei, Sprachmodell | gewöhnliche Karte, Klammern sichtbar |

Sprachmodelle und Quizlet-Listen schreiben fast immer eine Rückseite dazu,
oft genau die Lösungen der Lücken — darum kam es „oft“ vor.

## Behoben

- Eine Vorderseite mit `{{…}}` ist auf jedem Weg ein Lückentext
  (`artBeimEinlesen`). Rechenweg und Aufgabe bleiben, was sie sind.
- Wiederholt die Rückseite nur die Lösungen („Ansprache,
  Zielgruppenadäquanz“), fällt sie weg; eine echte Erläuterung bleibt.
- **Schon eingelesene Karten** stellt die App beim nächsten Start einmal um
  (Umstellung 3, mit Sicherung davor). Sie werden dann je Lücke neu
  abgefragt; was die Karte als gewöhnliche Karte an Lernstand hatte, zählt
  nicht mehr (die Historie bleibt).
- Listen zeigen Lückentexte als nummerierte Marken statt mit Klammern:
  Stapelansicht, Alle Stapel, Fehlerheft, Papierkorb, Einlese-Vorschau.
- Skill `anchor-stapel` und sein Python-Prüfer kennen dieselbe Regel.

Geprüft: 6 neue Prüfungen (797 gesamt), im Browser am Handymaß Umstellung,
Stapelansicht und Einlese-Vorschau.
