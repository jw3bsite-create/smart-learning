# Flüssigkeit und Bedienung – Fazit (23.12.2026)

**Fazit:** Die Ruckler kamen von über vierhundert Bewegungen zugleich (jede Linie für sich) und davon,
dass jede Seite bei jedem Besuch neu entstand. Beides ist weg. Alle Wechsel laufen jetzt mit 49 bis 60
Bildern in der Sekunde, auch der auf „Stapel“, der vorher bei 10 lag. Was bleibt, ist ein Hänger von
rund 0,1 bis 0,2 s beim Aufgehen eines Stapels, vierfach gebremst gemessen; auf einem iPhone ist er kürzer.

## Gemessen

`test-oberflaeche/fluessig.mjs`, vierfach gebremst, 51 Stapel und 760 Karten, beide Stände direkt
hintereinander auf demselben Rechner. Erster Besuch nach dem Öffnen.

| Seite | Bilder/s vorher | nachher | Hänger vorher | nachher | Bewegungen vorher | nachher |
|---|---|---|---|---|---|---|
| Start | 52 | 59 | 130 ms | 52 ms | 127 | 4 |
| Fächer | 53 | 56 | 104 ms | 105 ms | 13 | 8 |
| Stapel | 10 | 50 | 197 ms | 84 ms | 449 | 3 |
| ein Stapel | 40 | 49 | 198 ms | 185 ms | 46 | 11 |
| Stapel, zurück | 8 | 54 | 165 ms | 99 ms | 447 | 10 |
| Mehr | 59 | 60 | 41 ms | 22 ms | 3 | 3 |
| Fortschritt | 31 | 54 | 239 ms | 117 ms | 176 | 8 |
| Punkte | 53 | 55 | 129 ms | 84 ms | 34 | 33 |
| Einstellungen | 55 | 58 | 92 ms | 51 ms | 8 | 8 |
| Scrollen | 61 | 61 | 32 ms | 35 ms | 2 | 2 |

Zahlen schwanken von Lauf zu Lauf um einige Bilder und bis zu 50 ms.

## Was sich geändert hat

- **Linien** sind je Stapel ein Bild und bewegen sich nur beim ersten Öffnen und nach dem Abrufen.
- **Hauptseiten** bleiben im Speicher (`ui/Buehne.jsx`). Dafür kam React 19: `<Activity>` hält eine Seite
  verborgen bereit. Die Datei der App wurde dadurch rund 79 KB größer (ungepackt).
- **Übergang** beginnt erst, wenn die neue Seite steht. Alle Seiten laden nach dem Start im Hintergrund.
- **Abgleich** blockierte beim ersten Lauf 0,4 s am Stück, jetzt höchstens 0,06 s.
- **Leiste, Auswahlleisten, Säulen** lassen sich ziehen (Regeln 248 bis 250).
- **Startseite**: Die Runde läuft dort weiter (251), die Größe lässt sich mittendrin ändern (253).
- **Neu**: Tage bis zum Abitur (254), Strichliste, ähnliche Stapel vergleichen (255).

## Unterwegs gefunden

- Auf „Fortschritt“, „Einschätzung“ und „Auswertung“ tat der Zurück-Pfeil nichts. Behoben.
- Runden aus „Abrufen“ standen unter „Zuletzt geübt“ als „Gelöschter Stapel“. Behoben.
- Eine neue Rundengröße galt erst ab der übernächsten Runde (nur in der Zwischenfassung). Behoben.

## Offen

- Ziehen auf einem echten iPhone ausprobieren: kein Zurückwischen, kein Kontextmenü. Hier wurde mit
  nachgestellten Berührungen geprüft.
- Stand vor dieser Arbeit: Commit `d7dd0db`. Ein Zurück ist möglich, beide Fassungen benutzen Datenbankfassung 8.

## Umstieg geprüft

Mit erfundenem Bestand die Fassung davor geöffnet, abgerufen, dann auf `634675e` gewechselt: alle 3040
Datensätze unverändert, keine Fehler. Danach auf main geschoben.
