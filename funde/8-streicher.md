# 8 · Streicher: Was kann weg?

Grundlage ist die zusammengezählte Nutzung und der Quelltext. „Keine Zählung“ heißt: Die Nutzung erfasst das nicht, die Einschätzung ist dann eine Annahme. Seit dem neuen Design war wenig Zeit, Neues auszuprobieren.

## Alle Seiten, Übungen und Einstellungen

### Seiten

| Name | Wo | Vermissen? | Warum |
|---|---|---|---|
| Startseite (Zielbalken, Tagesfrage, Weitermachen) | Start | ja | Einstieg in jeden Lerntag |
| Gleichung des Tages | Start | kaum | keine Zählung; abschaltbar |
| Vorschläge, Lernwoche | Start | kaum | keine Zählung; stören wenig |
| Abrufen | Anker | ja | oft benutzt, der Kern der App |
| Stapel, Stapelseite, Bearbeiten, Erstellen | Stapel | ja | oft benutzt |
| Neue Karten prüfen | Stapel | ja | Eingelesenes wartet dort |
| Ordner, Suche | Stapel, Mehr | ja | Ordner sind angelegt |
| Ähnliche Stapel | Stapel | kaum | keine Zählung; nur zum Aufräumen |
| Fächer, Fachseite | Fächer | ja | ordnet alles |
| Klausuren, Endspurt | Fach | ja, später | nie benutzt, noch keine nötig |
| Punkte | Mehr | ja | Fächer und Noten sind eingetragen |
| Fehlerheft | Mehr | ja | keine Zählung; nutzt das Gelernte |
| Einschätzung, Fortschritt | Mehr | kaum | keine Zählung; reine Ansicht |
| Auswertung: „Was dir hilft“ | Fortschritt | nein | siehe Vorschlag 3 |
| Auswertung: Planer anpassen | Fortschritt | ja, später | braucht viele Wiederholungen |
| Erklären | Mehr | kaum | kaum benutzt, nichts gespeichert |
| Fragen mit Härtetest | Mehr | kaum | selten benutzt |
| Prüfungen auf Zeit | Mehr | ja, später | kaum benutzt |
| Tutor | nur über die Adresse | nein | siehe Vorschlag 1 |
| Papierkorb, Hilfe | Mehr, Einstellungen | ja | Sicherheit und Nachschlagen |

### Übungen und Stapelmenü

| Name | Vermissen? | Warum |
|---|---|---|
| Karteikarten | ja | oft benutzt |
| Lernen, Schreiben | ja | benutzt |
| Buchstabieren | nein | nie benutzt |
| Test | ja, später | nie benutzt, passt aber vor eine Klassenarbeit |
| Zuordnen | kaum | kaum benutzt, kurze Abwechslung |
| Meteor | nein | kaum benutzt |
| Thema abrufen, Aufgaben | kaum, später | nie benutzt; erscheinen nur bei passenden Karten |
| Vorab abfragen | kaum | keine Zählung; eine Zeile |
| Ganzen Stapel abrufen | ja | von dir entschiedene Ausnahme |
| Ruhen lassen | kaum | nie benutzt, aber ausdrücklich entschieden (19.11.) |
| Verschieben, Kopie, Zusammenführen, Sichern, Drucken | ja | selten nötig, dann ohne Ersatz |
| Alphabet, Frage und Antwort tauschen | kaum | lassen sich rückgängig machen, indem man zurückschaltet |
| Reihenfolge mischen | nein | siehe Vorschlag 2 |

### Einstellungen

| Name | Wo | Vermissen? | Warum |
|---|---|---|---|
| Karten je Runde, neue Karten am Tag, Rückstauportion | Lernen | ja | bestimmt die Menge |
| Ein Tag zählt ab, Schutz vor Doppeltipp | Lernen | kaum | steht gut auf der Vorgabe |
| Vier Nachsicht-Schalter | Lernen | kaum | alle stehen auf der Vorgabe |
| Karten je Übungsrunde | Lernen | ja | vom Vorgabewert verstellt |
| Gleichung: zeigen, Stufe, mehr | Lernen | kaum | keine Zählung |
| Lernregeln (elf Schalter) | Lernen | nein | nie umgestellt |
| Grundfarbe, Akzent, Regler, Hell/Dunkel, Schriftgröße | Aussehen | ja | verstellt |
| Schrift, Schriftfarbe, Fachfarben, Zeichen, Lerntage | Aussehen | ja | gehört zum neuen Design |
| Bewegungen, Glasleiste, Erklärtexte | Aussehen | ja | hilft am älteren Gerät und beim Lesen |
| Aussehen ablegen und übernehmen | Aussehen | kaum | keine Zählung |
| Abitur-Termin | Abitur | ja | für den Countdown |
| Kurzbefehle, Kalender | Erinnerung | ja, falls eingerichtet | keine Zählung |
| Push, Erinnerung bei offener App, Wochenplan | Erinnerung | nein | siehe Vorschlag 4 |
| Stimme | Stimme | ja | eigene Aufnahmen vorhanden |
| Cloud, Daten und Sicherung | eigene Seiten | ja | Datensicherheit |
| Sprachmodell, Quizlet-Knopf, Beispieldaten | Erweitert | kaum | keine Zählung; liegen schon abseits |

## Fünf Vorschläge, die stärksten zuerst

### 1. Den versteckten Tutor ganz entfernen

- **Was:** Die Seite ist seit dem 19.11. aus dem Menü genommen. Am iPhone als App kommt man nicht mehr hin, der Code wird aber weiter gebaut und geprüft.
- **Entscheidung von dir:** Damals hieß es „ausblenden“, nicht „löschen“. Darum braucht es ein neues Ja.
- **Stattdessen:** Erklären, mit dem Sprachmodell für die Lücken.
- **Verloren geht:** Der Dialog mit einem Fach-Tutor und das Mitnehmen seiner Anweisung. Gespeicherte Daten hängen nicht daran; alte Lernzeitblöcke behalten ihre Beschriftung.
- **Aufwand:** klein bis mittel.
- **Dateien:** `src/modes/Tutor.jsx`, `src/ui/Tutoren.jsx`, `src/core/tutor.js`, `src/core/drift.js`, `prompts/tutor-*.md`, `prompts/index.js`, `src/ui/Wegweiser.jsx`, `test/tutoren.test.js`, `regeln/uebungen.md`.

### 2. „Reihenfolge mischen“ aus dem Stapelmenü nehmen

- **Was:** Der Punkt überschreibt die eigene Reihenfolge der Karten dauerhaft, ohne Rückfrage und ohne Rückgängig, und das geht über den Abgleich auf alle Geräte. Die Karteikarten haben ein eigenes „Mischen“, das nichts verändert.
- **Beleg:** `src/ui/stapel/StapelMenue.jsx` (`kartenOrdnen(mische(karten)…)`), `src/core/bestand/karten.js`, `kartenOrdnen`; zum Vergleich `src/modes/Karteikarten.jsx`, Menüpunkt „Mischen“.
- **Stattdessen:** Mischen nur beim Üben.
- **Verloren geht:** Eine Liste absichtlich dauerhaft durcheinanderbringen. Schon gemischte Stapel bleiben, wie sie sind.
- **Aufwand:** klein.
- **Dateien:** `src/ui/stapel/StapelMenue.jsx`, gegebenenfalls Klicktest.

### 3. Die elf Schalter „Lernregeln“ und den Vergleich „Was dir hilft“ entfernen

- **Was:** Niemand kann beurteilen, was „Leicht, schwer, leicht“ oder „Klausur-Takt“ bei ihm bewirkt. Alle laufen gleichzeitig und wurden nie umgestellt, ein Vergleich „mit und ohne“ hat also keine zweite Seite. Außerdem lassen sich damit Schutzregeln des Leitsatzes abschalten, etwa dass KI-Vorschläge nicht übernommen werden.
- **Entscheidung von dir:** Die Maßnahmen stammen aus den Recherchen, jede bekam bewusst einen Schalter. Die Maßnahmen selbst bleiben alle an.
- **Stattdessen:** Feste Regeln. „Planer anpassen“ bleibt, die Zeile unter Fortschritt heißt dann so.
- **Verloren geht:** Einzelne Regeln abschalten und in der App vergleichen. `reviews.massnahmen` wird weiter geschrieben, `werkzeug/auswertung.mjs` kann also weiter auswerten. Gespeicherte Schalterwerte bleiben liegen und werden nicht mehr gelesen.
- **Aufwand:** mittel.
- **Dateien:** `src/ui/einstellungen/Lernregeln.jsx`, `Lernen.jsx`, `src/ui/Einstellungen.jsx`, `src/ui/rueckblick/Auswertung.jsx`, `Fortschritt.jsx`, `src/core/massnahmen.js`, `src/core/hilfe.js`, Prüfungen und Klicktest.

### 4. Push-Erinnerung entfernen, Kurzbefehle und Kalender behalten

- **Was:** Es gibt drei Wege für dasselbe, dazu die Meldung bei offener App. Die App sagt selbst, Push „kommt oft Stunden zu spät“. Die Meldung bei offener App erreicht nur den, der schon da ist. Push braucht einen eigenen Ablauf auf GitHub, ein Geheimnis und ein Zusatzpaket.
- **Vorher fragen:** Ob du Push oder die Meldung eingerichtet hast, zeigt die Zählung nicht.
- **Stattdessen:** Kurzbefehle am iPhone (auf die Minute) und Termine im Kalender.
- **Verloren geht:** Nachrichten von Anchor selbst, auch am PC, samt Wochenplan. Angemeldete Geräte bekommen nichts mehr. Die Tabellen in der Cloud bleiben ungenutzt, `wolke.sql` muss nicht neu eingespielt werden.
- **Achtung beim Bauen:** Kurzbefehle brauchen weiter `lageSchreiben`, `base64url`, `sha256hex` und `zeitzone` aus `push.js` sowie `tagesplan`. Diese Teile bleiben.
- **Aufwand:** mittel.
- **Dateien:** `src/ui/einstellungen/Push.jsx`, `Erinnerung.jsx`, `src/core/push.js`, `pushplan.js`, `erinnerung.js`, `src/ui/hintergrund.js`, `src/ui/Einstellungen.jsx`, `werkzeug/push-senden.mjs`, `.github/workflows/push-erinnerung.yml`, `package.json` (`web-push`), Dienst-Arbeiter, Hilfe, Prüfungen.

### 5. Meteor und Buchstabieren entfernen

- **Was:** Meteor ist kaum, Buchstabieren nie benutzt. Beide stehen in „Anders üben“ und müssen bei jeder Änderung an Bedienung und Aussehen mitgezogen werden. Bei Meteor zählt vor allem das Tempo, nicht das Erinnern.
- **Stattdessen:** Schreiben; dort lässt sich die Frage über das Menü vorlesen.
- **Verloren geht:** Das Spiel und das Diktat mit strenger Prüfung. Falls du für Spanisch Diktate willst, bleibt Buchstabieren; das ist echtes Abrufen. Alte Antworten und der Übungsstand bleiben gespeichert.
- **Aufwand:** klein bis mittel.
- **Dateien:** `src/modes/Meteor.jsx`, `Buchstabieren.jsx`, `modi.js`, `src/core/meteor.js`, `src/ui/stapel/AndersUeben.jsx`, `src/ui/Wegweiser.jsx`, `src/ui/einstellungen/Lernen.jsx` (Text), zugehörige Stilregeln, `test/meteor.test.js`, Klicktest.

## Wirkt überflüssig, soll aber bleiben

1. **Prüfungen und Test:** kaum oder nie benutzt, aber für Klausuren und Abitur gedacht. Vorher lässt sich das nicht beurteilen.
2. **Erklären:** kaum benutzt, aber die einzige Übung, in der man ein Thema frei in eigenen Worten aufbaut und in Fassungen verbessert. Für die mündliche Prüfung sinnvoll.
3. **Papierkorb, automatische Kopien, Zurückholen von Überschriebenem:** selten gebraucht, dann aber durch nichts zu ersetzen.
4. **Umzug:** sieht nach Einmalwerkzeug aus. Der Umzug auf eine eigene Adresse steht aber noch bevor.
5. **Klausuren und Ruhen:** nie benutzt. Die Klausuren steuern später den Endspurt, das Ruhen hast du ausdrücklich gewollt.
