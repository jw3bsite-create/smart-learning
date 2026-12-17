# Anchor neu gestalten („Tiefe“) – Fazit

Abschluss des Auftrags vom 17.12.2026. Plan: `2026-12-17 Tiefe – Plan.md`; einzelne Schritte: `notizen/Aufgaben/2026-12-17 Tiefe – Schritt 2/3/4.md`. Regeln: `DESIGN.md`, Abschnitt „Rangordnung“.

## Was jetzt gilt

- **Teil A**: Das Erscheinungsbild „Tiefe“ steht an erster Stelle (Signalgelb auf tiefem Petrol, Schibsted Grotesk und Literata, eigene Werte für hell, dunkel und tiefschwarz). Vorgabe bleibt „Anchor grün“. Die übrigen und die eigenen Bilder sind unverändert.
- **Teil B**: eine Rangordnung, die in jedem Bild gilt:
  - eine gefüllte Taste je Seite,
  - Listen als Zeilen,
  - ein größtes Element,
  - Akzent nicht als Rahmen,
  - Überschriften in der Bedienschrift.
- **Das Tiefenprofil**: Fällig treibt oben, was sitzt, liegt unten. Groß auf Fach- und Stapelseite, als Streifen in den Listen, immer mit Klartext.
- **Seiten**:
  - Start: Lernsnack, eine Zahlenzeile, „Weitermachen“.
  - Fächer und Stapel: Zeilen.
  - Stapel: Übungen nach Wirkung, Aktionen per Tipp.
  - Abrufen und Karteikarten: Vollbild ohne Logo-Leiste.
  - Punkte: eine große Zahl, die Halbjahre als Reihe.
  - Menü „Mehr“: Üben, Auswerten, Verwalten.
  - PC: 720 px Lesebreite, Liste und Detail nebeneinander.

## Was gefunden wurde

- **Wechselnde Schrift der Überschriften**: Das war kein Ladefehler. Überschriften liefen in der *Kartenschrift*, und die ist je Bild eine andere (in „Hellblau“ etwa eine Verdana-ähnliche). Jetzt stehen Überschriften immer in der Bedienschrift.
- **`tabular-nums` im Fließtext** setzte in Schibsted Grotesk ein Leerzeichen vor jedes Komma. Darum gilt es jetzt nur in Spalten.
- **„Fällig“ war im hellen Design auf Weiß unlesbar** (1,9 : 1). Dort ist `--gelb` jetzt dunkler. Das ändert die Farbe von „fällig“ leicht in „Papier“ und anderen hellen Bildern, aus Gründen der Lesbarkeit.

## Bewusste Abweichungen

- **Stapelseite**: Die Haupttaste „Abrufen“ ist der Lernsnack (dein Wunsch vom 28.11.). Eine zweite gefüllte Taste darüber hätte die Regel „eine Taste je Seite“ gebrochen.
- **Buchstabenabstand**: Einen Regler dafür gibt es in Anchor nicht. Geprüft wurde darum mit „Groß“ und 360 px.
- **Liste und Detail** gibt es nur bei Fächern und Stapeln, wie verlangt. Die übrigen Seiten haben die Lesebreite.

## Geprüft

- 842 Prüfungen, Lint, Bau und der Oberflächentest (Handymaß) laufen durch.
- `test/tiefe.test.js`: Text ≥ 4,5 : 1 und Haupttaste ≥ 3 : 1 in hell, dunkel und tiefschwarz.
- `test/tiefenprofil.test.js`: 6, 40 und 700 Karten.
- 360 px in Tiefe, Groß und Papier, je mit und ohne „Minimal“, auf 14 Seiten. Gefunden und behoben: die Leiste unter den Karteikarten und die Achse der Lernzeit; „Differentialrechnung“ als Fachname steht sauber.
- Schriften ohne Netz: Nach dem ersten Laden kommen Schibsted Grotesk und Literata aus dem Vorrat des Dienst-Arbeiters.
- Datenformat, FSRS, Punkteberechnung, Abgleich: nicht angefasst. Keine Schemafassung, keine Umstellung.

## Was noch offen ist

- Am Gerät prüfen: Wie fühlt sich das Tiefenprofil beim Sinken an? Ist der Streifen in der Fächerliste am iPhone auf einen Blick lesbar?
- Eigene Bilder, die mit einer alten Kartenschrift für Überschriften rechnen, sehen die Titel jetzt in der Bedienschrift. Das ist gewollt, aber eine sichtbare Änderung.
- Ist die neue Fassung angenommen, kann der Sicherungs-Tag `sicherung-2026-12-17-vor-tiefe` (nur lokal) weg.
