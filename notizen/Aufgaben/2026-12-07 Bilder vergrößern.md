# Bilder vergrößern

*7.12.2026, Wunsch des Nutzers: Bilder auf Karteikarten durch Antippen
vergrößern.*

## Was gebaut wurde

- Ein Tipp aufs Bild einer Karteikarte (und in den übrigen Übungsmodi, die
  `Seite` nutzen) öffnet es bildschirmgroß; am Telefon füllt das Fenster den
  Schirm. Ein Tipp aufs Bild, das Kreuz oder Escape schließt.
- Die Karte dreht sich dabei nicht um und es beginnt kein Wischen.
- Masken bleiben im großen Bild zu, solange die Seite verdeckt ist.
- Wo: `Bild` in `ui/basis.jsx` (`vergroessern`, `HALTEN`), `Seite` in
  `modes/gemeinsam.jsx`, CSS `.bild-tippbar`, `.bild-schleier`, `.bild-gross`.

## Leitsatz

Vergrößern zeigt nur, was ohnehin sichtbar ist; die Masken kommen mit.

## Offen

Im Abrufen ist es nicht eingeschaltet (dort liegen über den Masken die
Antwortfelder). Auf Wunsch leicht nachzuziehen.

## Geprüft

Am Handymaß im Browser: Flaggenbild mit zwei Masken, groß 372 statt 270
Punkte breit, Masken zu, Karte nach Öffnen und Schließen nicht gedreht.
Nicht am echten iPhone geprüft.
