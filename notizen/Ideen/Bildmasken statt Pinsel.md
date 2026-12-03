# Bildmasken statt Pinsel

Umgesetzt 3.12.2026 · Code: `src/core/masken.js`, `src/ui/Maskieren.jsx`

## Was sich ändert

Vorher: Mit dem Pinsel wurde die Lösung in einem abfotografierten Blatt
verpixelt — als neues Bild, die Lösung war danach im Bild weg.

Jetzt: Im Editor unter dem Bild **Masken** → Rechtecke über die Stellen
ziehen, die beim Fragen verdeckt sein sollen. Ziehen auf einer Maske
verschiebt sie, Tipp wählt aus, „Entfernen“ / Entf löscht, Rückgängig geht.

- Beim Fragen deckt die Maske zu — in **jedem** Modus.
- Beim Aufdecken im Abrufen hebt sie sich; ein gestrichelter Rahmen zeigt,
  wo die Lösung stand. Das Foto mit Lösung wird so selbst zur Rückseite.
- Im Lernsnack erscheint das Fragebild auf der Lösungsseite noch einmal offen.
- Schon verpixelte Bilder bleiben, wie sie sind; „Original“ holt sie zurück.

Passt zum Leitsatz: Die Maske erzwingt den Abruf, das Aufdecken gibt die
Rückmeldung — nichts wird erleichtert.

## Weiter denkbar (nicht gebaut, bräuchte Rückfrage)

- **Eine Abfrage je Maske** (wie Lückentexte mit `c1`, `c2` …): Jede Maske
  würde eigenständig geplant. Ändert Zählungen und Richtungen
  (`richtungenFuer`), also eine größere Sache.
- Masken in der Stapeldatei mitgeben, damit Arbeitsblätter aus dem Chat
  gleich maskiert ankommen.
