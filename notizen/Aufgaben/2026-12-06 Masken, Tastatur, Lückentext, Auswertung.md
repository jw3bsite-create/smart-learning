# Masken, Tastatur, Lückentext, Auswertung

*6.12.2026, nach fünf Bildschirmfotos des Nutzers vom iPhone.*

## Was gemeldet wurde

1. Bildmasken am Handy: Das Bild ist zu klein zum Maskieren.
2. Beim Tippen verschiebt sich die untere Leiste und steht mitten im Bild.
3. Lückentext: unklar, was er bedeutet und wie man ihn anlegt.
4. Auswertung („Wirken die Maßnahmen?“) sieht durcheinander aus.
5. Idee: mehr Apple-Stil auf iOS → `notizen/Ideen/Apple-Stil auf iOS.md`
   (noch nicht umgesetzt).

## Was gebaut wurde

| Punkt | Lösung | Wo |
|---|---|---|
| Masken | Dialog am Telefon bildschirmfüllend; Bild wächst bis zur Fläche, ohne Verzerrung; Zoom 1×–4× mit Scrollen; vergrößert Wahl „Masken“/„Verschieben“ | `ui/Maskieren.jsx`, `stil.css` |
| Tastatur | `html.tastatur-offen` bei Fokus eines Tippfelds (nur grober Zeiger) blendet Navigierleiste, +-Knopf und Rundenleiste aus | `ui/tastatur.js` |
| Lückentext | Knopf „Lücke“ (Markierung → `{{…}}`, noch einmal hebt auf), Zahl der Lücken, Vorschau mit Nummern, Hilfe-Frage, klare Platzhalter | `ui/Bearbeiten.jsx`, `core/model.js` (`lueckeSetzen`), `core/hilfe.js` |
| Auswertung | Je Kennzahl Kopf + Urteil als Marke, darunter mit/ohne als zwei Spalten (große Zahl, kleine Herkunft); Tageslast genauso | `ui/Auswertung.jsx` |

## Geprüft

- `test/luecke.test.js` (4 Prüfungen).
- Am Handymaß (390 × 844) im Browser:
  - Masken: Bild 356 statt 270 Punkte breit, Zoom ohne Überstand.
  - Lückentext: Markieren und „Lücke“ ergibt `{{Wasserstoff}}`, die Vorschau zeigt die Nummer.
  - Tastatur: Die Leiste ist beim Fokus weg und kommt danach zurück.
  - Auswertung: kein Überstand.
- Nicht am echten iPhone geprüft. Ob Safari die Leiste beim Tippen jetzt ruhig lässt, zeigt erst das Gerät.

## Nachtrag: Leiste verschwand

Nach dem Wechsel Start → Fächer → Start war die Navigierleiste weg. Die
Startseite setzt den Fokus von sich aus ins Antwortfeld des Lernsnacks; am
iPhone öffnet sich dabei keine Tastatur, die Erkennung blendete die Leiste
trotzdem aus. Jetzt muss zusätzlich der sichtbare Ausschnitt
(`visualViewport`) deutlich kleiner sein als das Fenster, also die Tastatur
wirklich offen.
