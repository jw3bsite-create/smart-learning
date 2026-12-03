# Erscheinungsbilder als Vorgaben (3.12.2026)

Wunsch: Die geschickten Erscheinungsbilder sollen die vorgegebenen sein,
mit kurzen Beschreibungen, „Heft“ heißt „Papier“, das Logo gehört zum Bild,
Standard beim ersten Öffnen ist „Anchor grün“ mit Logo auf Grün, erst die
dunklen, dann die hellen.

## Umgesetzt (`src/core/gestaltung.js`, `PALETTEN`)

| Reihenfolge | Name | Beschreibung | Logo auf Grün |
|---|---|---|---|
| 1 | Anchor grün | die Vorgabe: tiefes Grün auf Nachtblau, Logo auf Grün | ja |
| 2 | Grün | kräftiges Grün auf Anthrazit, Systemschrift, eng | nein |
| 3 | Blau | Türkis auf Nachtblau, runde Ecken, eng | nein |
| 4 | Nacht | ruhiges Blau auf Nachtblau, Karten in Buchschrift | nein |
| 5 | Groß | große Schrift und viel Luft, für müde Augen | nein |
| 6 | Papier dunkel | warmes Braun auf dunklem Grund, Karten in Buchschrift | nein |
| 7 | Papier | hell und warm wie ein Blatt Papier, Karten in Buchschrift | nein |

- Alle Werte wie in der geschickten Datei; „Heft Dunkel“ heißt jetzt „Papier dunkel“.
- Jedes Bild legt fest, ob das Logo auf Grün steht. Wer ein Bild wählt, bekommt das
  Logo mit. Nur bei „Anchor grün“ ist es an (in der Datei war es überall aus).
- Erster Start = Anchor grün. Geräte, die schon eingestellt sind, ändern sich nicht.
- Eigene Bilder, die eine Vorgabe nur doppeln (gleicher Name oder gleiche Werte,
  etwa das alte „Heft“), stehen nicht mehr doppelt in der Liste.
- Die alten Vorgaben „Werkstatt“ und „Heft“ sind entfallen.
- Anchor-Grün und der Anchor-Grund stehen jetzt auch in den Farbwahlen.

## Offene Frage

Soll das Logo auf Grün auch bei anderen Bildern an sein (z. B. Papier)?
Dann genügt je Bild `logoHintergrund: true`.

## Nachtrag: eigene Bilder

- Beim „Aktuelles speichern“ gibt es jetzt **Name, Beschreibung und den
  Schalter „Logo auf Grün“**. Das Logo wird immer mitgespeichert.
- **Umbenennen**: Stift an jedem eigenen Bild → Name, Beschreibung, Logo ändern.
- Die Kacheln zeigen die Beschreibung und „Logo auf Grün“ / „Logo schlicht“.
- Vorgegebene Bilder lassen sich nicht umbenennen (sie stehen im Code), nur
  ausblenden.
