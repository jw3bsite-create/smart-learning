# Bilder für ein Widget

Ein Widget gibt es noch nicht, hier liegen nur die Bilder dafür (`bilder/`, durchsichtig, dreifache
Größe). Geschrieben werden sie von `bilder.mjs` aus derselben Zeichnung wie in der App. Zum Bau der
App gehören sie nicht.

| Größe | Bild |
|---|---|
| klein mit Fisch | `<situation>-klein.png` |
| klein mit Strichliste | zeichnet das Widget selbst mit `ankerlisteBild` aus `core/strichliste.js`, ohne Bewegung. Zwei Beispiele: `strichliste-offen.png` (heute noch offen, Anker aus) und `strichliste-gelernt.png` |
| mittel, groß | `<situation>.png` |
| Sperrbildschirm | `sperrbildschirm.png`, einfarbig |

Treffen mehrere Situationen zu, gilt die erste in dieser Reihenfolge:

| | Situation | Bild | Überschrift | Satz |
|---|---|---|---|---|
| 1 | Geschafft | `fertig` | Fertig für heute. | Neun Tage am Stück. Bis morgen. |
| 2 | Nachts | `nachts` | Psst. | Er schläft schon. Morgen früh hat er fünf Fragen. |
| 3 | Rekord | `rekord` | So hell war es hier unten noch nie. | 14 Tage am Stück, dein Rekord. |
| 4 | Nach einer Pause | `pause` | Schön, dass du da bist. | Fünf leichte Karten zum Reinkommen. |
| 5 | Vor der Klausur | `klausur` | Chemie in 4 Tagen. | 12 Karten wackeln noch. Eine kleine Runde? |
| 6 | Morgens | `morgens` | eine fällige Frage | Eine Frage, dann schlafe ich weiter. |
| 7 | Abends | `abends` | Heute fehlt noch eine kleine Runde. | Fünf Karten, dann ist Ruhe hier unten. |

- Alle Zahlen hier sind Beispiele. Im Widget kommen sie aus den echten Daten, fehlt eine, fällt der Satz weg.
- iOS bestimmt selbst, wann sich ein Widget erneuert: Jeder Text muss auch eine Stunde später noch stimmen.
- Der Ton bleibt freundlich und kurz, nie vorwurfsvoll, auch nach langen Pausen.
- Die Farbe des Grunds ist `#0a2d38`.
