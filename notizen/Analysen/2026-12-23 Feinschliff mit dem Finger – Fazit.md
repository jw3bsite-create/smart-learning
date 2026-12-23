# Feinschliff mit dem Finger: Fazit

23.12.2026. Sechs Wünsche nach der Vorlage zum Anfassen: Leiste als eine Form, Ziehen ohne
Nachlaufen, Zuziehen, Antworten ohne Vorauswahl, ruhige Texte und ein flüssiger Fortschritt.

## Was jetzt gilt

- **Leiste:** eine Form mit einer Farbe. Nahe am Anker wächst ein Hals, dann umschließt sie ihn.
- **Ziehen:** Die Markierung sitzt genau unter dem Finger. Gezeichnet wird bei der Bewegung selbst,
  ohne React und ohne Layout (Regel 257).
- **Zuziehen:** Fach, Stapel und Blätter gehen nach unten zu, wenn sie ganz oben stehen (Regel 258).
  Die Abrufseite nicht. Ist in einem Blatt schon etwas eingegeben, geht es nur noch am Kopf.
- **Schalter gleiten, Antworten nicht** (Regel 256).
- **Fortschritt:** feste Höhe für den Text, und beim Wischen ändern sich nur Linie und Text.

## Gemessen

4-fach gebremst, 120 Fingerbewegungen in zwei Sekunden, 51 Stapel und 760 Karten
(`test-oberflaeche/gesten.mjs`):

| | Layouts vorher | nachher | Abstand vorher | nachher | Rechnen je Bild vorher | nachher |
|---|---|---|---|---|---|---|
| Leiste, ganz | 282 | 0 | – | – | 4,7 ms | 3,1 ms |
| Leiste, vor dem Anker | 8 | 0 | 1,2 Punkte | 0,0 | 2,6 ms | 1,6 ms |
| Auswahlleiste | 0 | 0 | 9,6 Punkte | 0,1 | 2,9 ms | 1,3 ms |
| Lernzeit | 104 | 104 | – | – | 4,8 ms | 2,7 ms |
| Lerntage | 104 | 104 | – | – | 3,9 ms | 2,7 ms |
| Linien im Stapel | 192 | 192 | – | – | 5,5 ms | 3,8 ms |
| Fach, Stapel, Blatt zuziehen | neu | 0 | neu | 0,0 | neu | 0,6 bis 1,1 ms |

Bei den Linien bleiben Layouts übrig, weil sich der Text ändert. Sie betreffen aber nur noch den
Textkasten: 5 Teile statt 347.

## Was nebenbei auffiel

- Der Schwung darf nicht je Berührungsmeldung gemittelt werden. Im Stromsparmodus kommen nur halb so
  viele, und ein kurzer Schubs verpuffte.
- Ein Stapel hat die Farbe seines Fachs. Ohne Abdunkeln sah man beim Zuziehen keinen Rand.

## Offen

Safari auf dem iPhone ließ sich hier nicht prüfen, nur Chromium mit echten Berührungen.
