# Verbesserungsliste – Stand am 16.12.2026

Abgleich mit der Obsidian-Notiz „Anchor – Verbesserungsvorschläge“. Regeln in
CLAUDE.md in Klammern.

## Gebaut

| Punkt | Wie |
|---|---|
| Fächer am PC: runde Marken, kein Umbruch | `.marke` mit kleiner Rundung, `nowrap` |
| Zahl am Reiter „Abrufen“ als Kugel | `.fuss-zahl` rund, feste Höhe |
| Plus-Knopf schöner | 56 px, feiner Rand, Schatten „Fenster“ |
| Startseite: abgeschnittene Teilkarten | Reiter und Vorschau laufen weich aus |
| Fächer am Handy kompakter | drei Zahlen in einer Zeile, Erklärzeile nur ohne „Minimal“ |
| Stelle im Stapel merken | Stand gilt 30 Lerntage statt bis 4 Uhr (193) |
| Stapel per Tastenkürzel | Alt+N neuer Stapel im Editor, Alt+E Erstellen (194) |
| Nicht gewusste Karteikarten | Fehlerliste je Stapel über Tage + „mehrmals falsch“ am Ende (195) |
| Hardcore-Modus | „Härtetest“: Zeitdruck, nur Schwaches, nur nächste Klausur (196) |
| Quizlet: Stapel zusammenführen | Stapelansicht → „Andere Stapel hierher holen …“ (197) |
| Quizlet: Diagramme beschriften | Editor → „Diagramm beschriften …“ (198) |
| Lernmodus nach der Recherche | Frage zuerst, leichteres Ende (199) |
| Skill: keine Nebeninfos | Regel im Skill `anchor-stapel` (200) |

## Nur geprüft

- **Punkte-Abgleich**: seit Regel 148 (3.12.) mischt der Abgleich je Leistung;
  die Prüfungen dazu laufen grün. Falls es trotzdem noch vorkommt: welches Gerät
  zuerst, welches danach, und ob beide schon die Fassung nach dem 3.12. hatten.
- **Bild 7 von 7**: laut Nutzer schon behoben.

## Entwurf, nicht live

- **Konto-Einsicht** für den Verwalter: `notizen/Ideen/2026-12-16 Konto-Einsicht – Entwurf.md`.
  Braucht ein echtes Supabase-Projekt zum Prüfen und eine Einwilligung der Eingeladenen.

## Gestrichen oder später

- Meteor-Modus: vom Nutzer aus der Liste genommen.
- Bibliothek, Entwicklermodus, Rechtschreib-Modus: „noch nicht“.
- Quizlet: Unterschiede markieren, Vorlesen in Lernen: nicht gewählt.
- Offen ohne Entscheidung: Skill je Fach fürs Übertragen, Fächerzuordnung (braucht
  die Themen), Minimal-Modus durchsehen, Lernsnack-Symbole in Minimal, Klausuren
  als Leistung, mit Freunden teilen, Sicherheitslücken-Recherche (teilweise erledigt).

## Nicht prüfbar in der Cloud

- Am echten iPhone: Tastenkürzel (nur PC), Diagramm-Dialog am Telefon, Uhr im
  Härtetest bei Hintergrund (läuft weiter, auch wenn die App kurz verdeckt ist).
- Konto-Einsicht: keine Supabase-Umgebung.

## Nachtrag am selben Abend

- Die Klappe „Mehr“ auf der Startseite ist wieder weg: Prüfungen, anstehende
  Karten, Chemie und Vorschläge stehen offen darunter (Nutzer: lieber scrollen).
- Die Karten-Vorschau (Weitermachen, anstehende Karten) steht in einem Rahmen;
  vorher wurden die Nachbarkarten am Rand hart abgeschnitten.
- Fachkacheln: „···“ auf Höhe des Namens, „Abrufen“ in der Zeile der Marken (bricht nicht mehr darunter um).
- Fächer am Handy: Name, Marken und Balken mit gleichem Abstand; „… überfällig · mehr unter ?“ steht nur noch nach „?“. Der Rahmen der Karten-Vorschau hat keinen eigenen Grund mehr, nur einen Rand in Akzentfarbe wie der Lernsnack.
- Startseite: unter „Weitermachen“ die zuletzt gelernten Fächer (drei) und die zuletzt erstellten Stapel (vier), je ein Tipp öffnet Fach oder Stapel.
