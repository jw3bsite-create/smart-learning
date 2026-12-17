# Tiefe – Schritt 3: Fächer und Stapel

Teil des Auftrags „Anchor neu gestalten“ (Plan: `notizen/Analysen/2026-12-17 Tiefe – Plan.md`).

## Gebaut

- **Tiefenprofil** (`core/tiefenprofil.js`, `ui/Tiefenprofil.jsx`): jede Abfrage ein Punkt, Tiefe aus der FSRS-Stabilität (logarithmisch, Boden bei 365 Tagen). Fällig an der Wasserlinie in der Farbe für „fällig“, ungesehen als Ring über der Linie. Ab 160 gesehenen Punkten acht Schichten. Klein in Listen nur drei Schichten. Geprüft mit 6, 40 und 700 Karten.
- **Fächer**: „Alles abrufen“ oben, Fächer als Zeilen (Punkt, Name, „12 fällig, 15 neu“, Streifen, neutrale Abruftaste), leere Fächer am Ende, Tageslage als „Ausblick“ unten.
- **Fachseite**: großes Profil mit Klartext, eine Haupttaste „Abrufen“, Auswahl und Fragen als kleine neutrale Tasten, Stapel und Ordner als Zeilen.
- **Stapel**: Profil statt Fortschrittskasten, Übungen nach Wirkung, Kartenliste nur Frage und Antwort, Aktionen per Tipp, Löschen abgesetzt und zehn Sekunden widerrufbar.

## Was wohin gezogen ist

| Was | Vorher | Jetzt |
|---|---|---|
| Fach hinzufügen, Termine in den Kalender, Stapel zuordnen | Knöpfe auf der Fächerseite | „···“ oben rechts auf Fächer |
| Neuer Ordner, Stapeldatei einlesen (Stapel) | Knöpfe im Kopf | „···“ oben rechts auf Stapel |
| Neuer Ordner, Stapel hinzufügen, Stapeldatei (Fach) | Knopfreihe | „···“ neben „Neuer Stapel“ |
| Tageslage (Heute fällig, Neu heute, 30 Tage) | Kasten oben auf Fächer | Abschnitt „Ausblick“ unter der Fächerliste |
| Fortschritt mit Stufenbalken (Stapel) | Kasten | Tiefenprofil mit Klartext |
| Bearbeiten, Stern, Vorlesen, Abhaken, Löschen je Karte | fünf Symbole an jeder Zeile | Tipp auf die Karte |
| Stufe je Karte (Neu, Lernend …) | Marke an jeder Zeile | im Profil zusammengefasst |

## Die drei schwächsten Stellen nach den Fotos – behoben

1. **„3 fällig , 8 neu“**: `tabular-nums` gibt in Schibsted Grotesk auch dem Komma Ziffernbreite. In Fließtext entfernt, in Spalten bleibt es.
2. **Kartenliste noch als Kästen**: jetzt Zeilen mit Trennlinie.
3. **Kopf der Fachseite brach um** (Plus und Zahnrad unter dem Titel): Titel darf schmaler werden und trennt (`hyphens: auto`).

Dazu: zweite gefüllte Taste „Übernehmen“ (Zielbehaltung) neutral; Rückgängig-Leiste über der Navigationsleiste.

## Abweichung vom Auftrag

Auf der Stapelseite ist der **Lernsnack** das Abruf-Element (Regel 97, eigener Wunsch). Er ist schon ein vollwertiger Abruf mit „Fertig“ als Akzent-Taste; eine zweite Haupttaste „Abrufen“ darüber hätte zwei gefüllte Tasten ergeben. „Ganzen Stapel abrufen“ ist darum eine kleine neutrale Taste.

## Offen für die nächsten Schritte

- Punkte und Menü „Mehr“ (Schritt 4).
- PC: 720 px Lesebreite, Liste und Detail nebeneinander; Karteikarten-Einstellungen ins Menü (Schritt 5).
