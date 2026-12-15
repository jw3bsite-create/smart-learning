# Design Phase 2 – Startseite geordnet (15.12.2026)

Umgesetzt wie vorgeschlagen (siehe `notizen/Ideen/2026-12-15 Startseite ordnen – Vorschlag.md`).

## Was sich geändert hat

- **Immer offen:** Ziel, Lernsnack bzw. Karteikarten, Heute, Nachprüfung (schmal),
  offene Runde, Umzugshinweis, Weitermachen.
- **Unter „Mehr“** (Klappe am Ende, offen/zu merkt sich das Gerät): Nächste Prüfungen,
  anstehende Karten, Chemie, Vorschläge. Der Inhalt wird erst gebaut, wenn die Klappe
  offen ist; ist sie leer, steht „Gerade nichts weiter.“
- **Woanders:** Fächerkacheln nur noch auf der Seite Fächer; „Letzte 7 Tage“
  (`ui/Wochenbild.jsx`) unter Fortschritt, nach Flamme und Lernzeit.
- **Entfallen:** „Schnell“ – Fragen, Erklären, Prüfungen, Alle Stapel und Fortschritt
  stehen in der Seitenleiste (am Handy über das Menü).
- Ungenutzte Stile weg (`.start-faecher`, `.schnell-raster`).
- CLAUDE.md: Regel 192, Verweis an Regel 111.

## Geprüft

- lint, no-undef, 820/820 Prüfungen, Bau, Oberflächentest „Alles bestanden“.
- Vorher/Nachher-Bilder (Start und Fortschritt, Handy und PC) in dunkel, hell, Nacht, Groß;
  dazu die Startseite mit offener Klappe.
- Keine Seite seitlich verschiebbar; Kopf der Klappe 50 px (Anchor grün) bis 70 px (Groß),
  also über 44 px.
- Die Startseite am Handy mit Beispieldaten: vorher etwa 2600 px lang, jetzt etwa 1400 px.

## Nicht geprüft

- Kein echtes iPhone/iPad.
- Die leere Klappe („Gerade nichts weiter.“) nur gelesen, nicht fotografiert.
