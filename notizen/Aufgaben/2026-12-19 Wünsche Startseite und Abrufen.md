# Wünsche Startseite und Abrufen (19.12.2026)

Grundlage: Liste des Nutzers mit sieben Bildschirmfotos (Handy und PC).
Umgesetzt in Regel 214 der CLAUDE.md.

## Umgesetzt

| Wunsch | Lösung |
|---|---|
| Fach in „Weitermachen“ anklickbar | Fach › Ordner als Weg unter jedem Stapel, der Punkt führt ins Fach (`ui/Herkunft.jsx`) |
| Aus dem Stapel zurück in Ordner und Fach | Pfad über dem Titel; Zurück ohne Verlauf in die nächste Stufe (`stapelHerkunft`) |
| Reaktionsgleichung im neuen Look | Fläche, Stufen als Pillen, kein doppelter Titel, ruhigere Felder |
| Fokus am PC | Pfeil am Rand des Details oder Taste F: Liste und Seitenleiste weg |
| Plus-Knopf am PC | langer „Neu“-Knopf in der Akzentfarbe oben in der Seitenleiste |
| Fragen = Härtetest | ein Eintrag „Fragen“, die Härtetest-Schalter stehen auf der Seite |
| Abrufen statt Karteikarten oben | Wahl entfernt, Startseite und Stapel zeigen immer den Lernsnack |
| Direkt einschätzen am PC/iPad | „Lieber tippen“ gilt nur noch für eine Karte |
| Bewertungsknöpfe | Beschreibungen weg, nur Note und Abstand; 2 × 2 entfernt |
| Ziffern 1, 2, 3 | Fehler behoben (riefen die Bewertung statt der Einschätzung), beim Schreiben Alt+Ziffer, Hinweise leise und nur am PC |
| Neues Erscheinungsbild | „Anchor“: Logo-Grün auf kühlem Nachtblau, Schibsted Grotesk und Literata, „fällig“ in Gold |
| Icons | Sprechblase (Fragen), Klemmbrett (Prüfungen), Waage (Kalibrierung); Flammenzeile weg |
| Farben | alle Töne gleich hell und gedämpft; „Verwalten“ neutral |
| Gelöschte Probestapel | Vermutete Ursache (an deinen Daten nicht geprüft): Beim Löschen von Beispielfach oder -ordner bleiben die Stapel (Regel 51). Hinweis mit „Entfernen“ unter Fortschritt und Alle Stapel |
| Leere Stapel | Rückfrage beim Verlassen des Editors |
| Eigene Stimme abspielen | Vermutete Ursache (am iPhone nicht geprüft): `play()` erst nach dem Laden aus der Datenbank, das blockt Safari. Jetzt vorab geladen, zweiter Tipp hält an; Aufnahme in Akzent statt Rot |

## Nicht am Gerät geprüft

- Abspielen der eigenen Stimme am iPhone (im Prüfbrowser gibt es kein Mikrofon).
- Ob ältere am PC aufgenommene WebM-Dateien am iPhone spielen; wenn nicht, erscheint jetzt eine Meldung.
- iPad: Tastenhinweise sind bei Fingerbedienung ausgeblendet, die Anordnung folgt der Breite.

## Zur Idee „Apple-Design-Skill für die Übergänge“

Das passt gut zur App, wenn der Skill eingegrenzt wird:

- Bewegung bleibt an `--wechsel` und den drei Dauern aus DESIGN.md gebunden, damit „Ruhige Oberfläche“ und `prefers-reduced-motion` weiter alles abschalten.
- Federkurven (leichtes Überschwingen) eignen sich für Blätter, Menüs und das Tiefenprofil, nicht für die Knopfzone im Abrufen: Dort soll nichts unter dem Finger wandern.
- Die View Transitions (Regel 83) sind schon der richtige Unterbau; der Skill würde Kurven und Dauern liefern, keinen neuen Mechanismus.
- Vorher eine Liste der Stellen, an denen sich etwas bewegt, sonst wird es schnell zu viel.

## Potenzial für Feinschliff (Vorschläge, nicht gebaut)

1. **Startseite: eine klare Hauptaufgabe.** Ist die Tagesportion geschafft, könnte der Lernsnack einer Zeile „Für heute fertig · morgen etwa N“ Platz machen, statt „Fragen üben“ anzubieten.
2. **Gleichnamige Stapel in Weitermachen.** Berichtigt am 22.12.: Die Liste nennt jeden Stapel nur einmal; zwei gleiche Zeilen sind zwei Stapel mit demselben Namen.
3. **Zahlenzeile antippbar machen.** „3 Min. gelernt“ und „5 Abrufe“ könnten wie die Flamme zum Fortschritt führen.
4. **Erste Woche.** Ein kurzer Leitfaden (Fach anlegen → Stapel → erstes Abrufen) statt leerer Abschnitte.
5. **Nachprüfung prominenter.** „Gestern sicher, aber falsch“ ist der wertvollste Hinweis der Seite und steht unter Weitermachen; er gehört direkt unter den Lernsnack.
6. **Prüfungen mit Countdown-Farbe nur unter 14 Tagen**, sonst bleibt die Liste ruhig.

## Fazit

Die meisten Punkte waren Bedienfragen (Wege, Knöpfe, Zahlen). Zwei waren echte Fehler mit klarer Ursache: Ziffern im Abrufen und das gemerkte „Lieber tippen“. Beim Abspielen der eigenen Stimme ist die Ursache vermutet, nicht bestätigt. Die gelöschten Probestapel sind vermutlich eine Folge von Regel 51; dafür gibt es jetzt den Hinweis zum Entfernen.
