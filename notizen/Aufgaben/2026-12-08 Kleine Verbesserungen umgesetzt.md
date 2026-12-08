# Kleine Verbesserungen umgesetzt (8.12.2026)

Auftrag: aus `Ideen/Kleine Verbesserungen (Dezember 2026).md` die Punkte
1, 2, 4, 7, 8, 11 und 12, dazu „im Abrufen von der Einschätzung zurück zur
Eingabe“. Danach weitere Fehler suchen.

## Gebaut

| Punkt | Was | Wo |
|---|---|---|
| 1 | Rückseite der Karteikarten zeigt das maskierte Fragebild offen (auch Vorschau, Lernsnack) | `loesungsBild` in `core/masken.js` |
| 2 | Abrufen: Frage- und Lösungsbild nach dem Aufdecken vergrößerbar, Lösungsbild bis 160 statt 120 Punkte | `modes/Abrufen.jsx` |
| 4 | Enter in einem Maskenfeld springt ins nächste, im letzten: Antwort fertig | `Bild` in `ui/basis.jsx` |
| neu | Von der Einschätzung zurück zur Eingabe: „Weiterschreiben“, Rücktaste; die Erinnerungszeit läuft weiter | `eingabeWiederOffen` in `core/ablauf.js`, `fortsetzen` in `ui/stoppuhr.js` |
| 7 | Am Ende der Karteikarten: „Nur die N nicht gewussten“ (letzte Antwort falsch) | `nichtGewusst` in `core/wiedervorlage.js` |
| 8 | Karteikarten: letzte Bewertung zehn Sekunden lang zurücknehmen, Taste Z | `antwortZuruecknehmen` in `core/bestand.js` |
| 11 | Antworten mit Hinweis fallen aus der Kalibrierung; im Planer bleiben sie in der Folge, werden aber nicht bewertet | `core/kalibrierung.js`, `core/optimierer.js` |
| 12 | „···“ oben rechts in Abrufen und Karteikarten: Tastenkürzel (auch Taste „?“) und Einstellungen | `ModusMenue` in `modes/gemeinsam.jsx` |

Punkt 11 so verstanden: „weglassen“ = die Antworten mit Hinweis weglassen.
Wenn gemeint war, den Punkt nicht zu bauen: `zaehlt` in `kalibrierung.js`
und `hinweis` in `optimierer.js` zurücknehmen.

## Unterwegs gefundene Fehler

- **Leertaste im Maskenfeld deckte auf.** Die Regel „Leertaste deckt auf,
  solange nichts geschrieben ist“ sah nur das Hauptfeld; wer in einer Maske
  „New York“ tippte, deckte beim Leerzeichen auf.
- **„Gut“ kaum lesbar** im Erscheinungsbild „Anchor grün“: dunkelgrüne
  Schrift (Akzent) auf dunklem Grund. Jetzt `--ton-blau`.
- **Sitzung ging verloren** (entstand mit dem Rückgängig und wurde vor dem
  Commit behoben): Wer am Ende innerhalb der zehn Sekunden „Noch eine Runde“
  tippte, dessen Runde wurde nie gemerkt.

## Geprüft

- 779 Prüfungen (neu: `test/uebungzuruck.test.js`, Ergänzungen in
  `masken`, `ablauf`, `hinweis`).
- Im Browser am Handymaß (390 × 844): Masken anlegen, im Abrufen beide
  Felder füllen (Leertaste, Enter, Weiterschreiben, Rücktaste), vergrößern,
  Menü, Kürzel, „?“, Einstellungen; Karteikarten: offenes Maskenbild,
  Rückgängig per Taste, ganze Runde bis zum Ende, „Nur die nicht
  gewussten“, Sitzung gemerkt. Keine Konsolenfehler.
- Nicht am echten iPhone geprüft.

## Offen aus der Ideenliste

3 (Zoomen im großen Bild), 5 (eine Abfrage je Maske, braucht Rückfrage),
6 (Masken in der Stapeldatei), 9 (Fehler am Ende als Karten zählen),
10 (Hinweis nach zehn Sekunden im Lernsnack — erst nach der Erklärung, was
der Lernsnack ist).
