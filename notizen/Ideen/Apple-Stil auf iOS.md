# Apple-Stil auf iOS

*Idee vom 6.12.2026, noch nicht umgesetzt. Der Nutzer schickt evtl. noch
Bildschirmfotos aus anderen Apps, die zeigen, was gemeint ist.*

## Worum es geht

Auf dem iPhone soll sich Anchor mehr wie eine Apple-App anfühlen: Auswahl,
Rückfragen und kleine Menüs sehen aus wie die von iOS, die **Inhalte bleiben
die von Anchor**. Viele Apps machen das so.

Beispiel des Nutzers: Die **Rundengröße beim Abrufen** (Klein, Mittel, Groß,
Frei) erscheint in einem Fenster im Apple-Stil, darin stehen die
Möglichkeiten von Anchor.

## Mögliche Bausteine

- **Blatt von unten** (Sheet) mit Griff oben, abgerundeten oberen Ecken und
  Wischen nach unten zum Schließen. Heute ist ein Dialog am Telefon zwar
  schon ein Blatt von unten, aber ohne Griff und ohne Wischen.
- **Aktionsblatt** (Action Sheet): Liste großer Zeilen, abgesetzter Knopf
  „Abbrechen“ darunter. Passt für „···“-Menüs, Rundengröße, Kartenmenü.
- **Kontextmenü** mit unscharfem Hintergrund (`backdrop-filter`) statt des
  eigenen `Menue`.
- **Gruppierte Listen** (Inset Grouped) in den Einstellungen: weiße/graue
  Gruppen mit Trennlinien, Pfeil rechts.
- **Segmentsteuerung** statt einzelner Knöpfe für Wahlen wie
  hell/dunkel, mit/ohne.
- Schrift: `-apple-system` / SF Pro als Wahl, wo heute die eigene Schrift
  steht (nur auf iOS).
- Haptik geht im Browser auf dem iPhone nicht (keine Vibration-API in Safari).

## Wo es anknüpft

- `Dialog` in `ui/basis.jsx` (schon Blatt am Telefon ≤ 640 px) und
  `ui/dialogstapel.js` (Escape, Fokus).
- `Menue` (klappt nach oben, wenn unten kein Platz ist).
- `RundenWahl` in `modes/Abrufen.jsx` (Doppeltipp startet, Regel 108):
  Im Blatt bliebe ein Tipp = wählen und starten? Vorher klären.
- Erkennen: `useBreit()` / grober Zeiger; nur iOS über die Plattform
  (`navigator.platform`/`maxTouchPoints`), am besten als Gestaltungswahl
  „Wie iOS“ mit Vorgabe automatisch.

## Leitsatz-Prüfung

Rein äußerlich. Nichts davon darf das Abrufen erleichtern: Die Knopfzone im
Abrufen (Regel 95) bleibt, wie sie ist, nur Wahl- und Menüfenster ändern
ihre Gestalt.

## Offene Fragen an den Nutzer

- Welche Apps meint er (Bildschirmfotos)?
- Nur iPhone oder auch iPad und Mac (Safari)?
- Alle Dialoge oder zuerst nur Wahlen (Rundengröße, Menüs)?

## Bewegung nach Apples Regeln (24.12.2026)

Als Vergleich zum Anfassen gebaut: links wie heute, rechts nach Apples Regeln für flüssige
Oberflächen. Der Text des Skills „apple-design“ war dabei nicht zugänglich.

- **Lohnt sich:** Blätter laufen mit dem Tempo des Fingers weiter. Heute bremst das Blatt nach dem
  Loslassen kurz ab, weil jede Rückkehr mit einer festen Kurve neu anfährt.
- **Lohnt sich, größter Umbau:** Ein Stapel dreht beim Öffnen unterwegs um. Heute springt er auf den
  zweiten Tipp erst ganz auf, weil sich ein Übergang des Browsers nur überspringen lässt.
- **Lohnt sich, klein:** Knöpfe geben nach, außer im Abrufen.
- **Kaum zu sehen:** federnde Auswahlleiste.
- **Eher nicht:** Leiste aus Glas. Die Schrift wird schlechter lesbar.

**Fazit:** Der Finger führt schon heute genau. Was fehlt, ist der Schwung nach dem Loslassen.
Der Nutzer wählte Schwung, Umdrehen und nachgebende Knöpfe; das Glas gibt es als Schalter in den
Einstellungen, von Haus aus aus.

**Nach dem Bauen:** Für das Umdrehen war kein neuer Übergang nötig, es reicht, die Bewegungen des
Browsers anzuhalten und zurückzustellen. Das Glas ist mit 66 % Tönung und weißer Schrift gut lesbar,
der Einwand oben gilt so nicht mehr. Offen ist nur, ob Safari die Bewegungen eines Übergangs
herausgibt; wenn nicht, springt es dort wie früher.
