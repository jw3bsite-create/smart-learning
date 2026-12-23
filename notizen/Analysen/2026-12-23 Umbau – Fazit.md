# Umbau von Anchor: Fazit

Stand 23.12.2026. Zwei Aufträge vom 22.12.: alles unter der Oberfläche besser machen,
und das neue Design nach den eigenen Vorlagen. Messwerte und jede Funktion mit ihrem
Ort stehen in `UMBAU.md`.

## Daten

- Ändern zwei Geräte dieselbe Karte, gilt es jetzt Feld für Feld. Was unterliegt, bleibt
  90 Tage liegen und lässt sich zurückholen.
- Der Abgleich schickt nur, was sich geändert hat, und prüft alle vier Wochen den ganzen
  Bestand. Ein einzelner übergroßer Eintrag hält die anderen nicht mehr auf.
- Der Wechsel von der alten auf die neue Fassung ist nachgestellt: Kein Datensatz fehlt.

## Sicherheit

- Konto B kommt nicht an Daten von Konto A. 109 Prüfungen an einem echten Postgres
  belegen das für jede Tabelle, jede Funktion und den Bilderspeicher, vor jedem Veröffentlichen.
- Neu: Obergrenzen je Konto, zweiter Faktor, mindestens 12 Zeichen für neue Passwörter,
  engere Regeln im Browser, Suche nach Lücken in Paketen bei jedem Bau.
- Was in Supabase selbst umzustellen ist: `Aufgaben/2026-12-23 Supabase absichern.md`.

## Code

- Rechnen und Zeichnen sind getrennt. Die größte Komponente hat 289 Zeilen statt 2109.
- `bestand.js` hatte 1450 Zeilen, jetzt 350. Die Befehle liegen je Bereich in `core/bestand/`.
- `CLAUDE.md` trägt nur noch, was immer gilt. Der Rest steht je Bereich in `regeln/`.

## Tempo

| | vorher | nachher |
|---|---|---|
| Start | 246 ms | 121 ms |
| Start mit 10.000 Karten | 3.879 ms | 836 ms |
| Nächste Frage nach dem Bewerten | 36 ms | 19 ms |
| … mit 10.000 Karten, längstes | 174 ms | 33 ms |
| Taste beim Bearbeiten | 17 bis 20 ms | 1 ms |

Langsamer wurde nur das Öffnen eines kleinen Stapels, 33 statt 13 ms. Die Seite zeigt mehr.
Gemessen in Chromium, nicht auf einem iPhone.

## Was dabei zu lernen war

- Der Start hing an der Historie: Die App las jede Antwort, bevor sie eine Frage zeigte.
  Fünf Wochen reichen für die erste Seite, der Rest kommt danach.
- Ein Wechsel lässt sich vorher proben: alte Fassung öffnen, füllen, neue darüberlegen,
  jeden Datensatz vergleichen. Das gehört vor jedes größere Veröffentlichen.

## Fazit

Fertig gebaut und geprüft (990 Prüfungen, 109 für die Cloud, 18 Bereiche im Klicktest).
Offen sind das Ja zum Veröffentlichen, die Klickliste in Supabase und die Entscheidung,
ob der ungenutzte Code weg soll.
