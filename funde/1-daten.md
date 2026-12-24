# Funde 1: Daten

Stand 24.12.2026. Alles mit erfundenen Daten, echtem Code, nachgebauter Cloud und fake-indexeddb.
Die Skripte liegen in der Arbeitskopie unter
`/tmp/claude-0/s/767468137650/scratchpad/kopie/daten/probe/` (nicht dauerhaft).

### D1 Geht die Uhr eines Geräts vor, lassen sich Startseite und Abrufen nicht mehr öffnen.
- **Was man davon merkt:** „Diese Seite ist hängen geblieben“, auf der Startseite und beim Abrufen, immer wieder, bis das falsche Datum erreicht ist. Es genügt, dass eine Karte einmal mit falscher Uhr bewertet wurde, auch auf dem anderen Gerät, denn der Abgleich bringt sie mit. Ein Rechner, der lange ohne Internet läuft und dessen Uhr niemand nachstellt, ist so ein Fall.
- **Beleg:** `src/core/fsrs.js:180` (`bewerteKarte`) und `:247` (`vorschau`) rechnen ohne Schutz. Liegt `last_review` an einem späteren Tag als jetzt (nach Weltzeit, ein Tag genügt), wirft ts-fsrs `Invalid delta_t "-1"`. `src/ui/abrufen/lauf.js:139-145` ruft `vorschau` beim Zeichnen auf, darum fällt die ganze Seite. In der gebauten App nachgestellt (`probe/uhr-browser.mjs`, mit `WEG=/start` und ohne). Die Grenze zeigt `probe/uhr.mjs`: Mitternacht Weltzeit, in Deutschland 1 oder 2 Uhr.
- **Wirkung:** 4 · **Aufwand:** klein · **Risiko für Daten:** nein (vorhandene bleiben, neue Antworten lassen sich aber nicht geben)
- **Vorschlag zur Behebung:** In beiden Funktionen als Zeit mindestens `last_review` nehmen. Erledigt, wenn eine Prüfung mit einer Bewertung „von morgen“ Vorschau und Bewerten ohne Fehler durchläuft.

### D2 Legen beide Geräte eine Klausur an, verschwindet eine davon ohne Spur.
- **Was man davon merkt:** Am Handy eine Klausur eingetragen, am PC eine andere, bevor beide abgeglichen waren: Danach gibt es auf beiden nur noch die vom PC. Unter „Überschriebene Änderungen“ steht nichts. Dasselbe trifft zwei neue Fassungen einer Erklärung und zwei geänderte Schritte eines Rechenwegs.
- **Beleg:** `src/core/feldzeit.js:142-163` mischt je Feld, und eine Liste ist ein einziges Feld (`klausuren`, `fassungen`, `schritte`). `src/core/unterlegen.js:22` zeigt nur Felder, die ein Text sind, Listen also nie. Nachgestellt: `probe/faelle.test.js` Fall 1 (Klausuren: `["Klausur vom PC"]`, zurückholbar 0) und Fall 2 (Erklärung), `probe/faelle4.test.js` Fall 10 (Rechenweg). Punkte sind nicht betroffen, sie werden je Leistung gemischt.
- **Wirkung:** 4 · **Aufwand:** mittel · **Risiko für Daten:** ja
- **Vorschlag zur Behebung:** Klausuren und Erklärungsfassungen je Eintrag zusammenführen wie die Punkte (samt Vermerk für Gelöschtes), Rechenwege wenigstens zurückholbar machen. Erledigt, wenn `test/zweigeraete.test.js` nach beiden Klausuren beide findet.

### D3 Versehentlich gelöschte Punkte lassen sich aus einer Sicherung nicht zurückholen.
- **Was man davon merkt:** Nach „Alles ersetzen“ oder „Zurückholen“ stehen die Punkte kurz wieder da und sind nach dem nächsten Abgleich erneut weg. Umgekehrt kommen Punkte, die erst nach der Sicherung eingetragen wurden, durch den Abgleich wieder, obwohl man den alten Stand wollte.
- **Beleg:** `src/core/abgleich.js:237-245` sammelt die Vermerke „gelöscht“ (`entfernt`) von beiden Seiten. `planErsetzen` (`src/core/sicherung.js:207-218`) stempelt nur den Fachsatz neu, nicht die einzelne Leistung; der Vermerk in der Cloud ist jünger und gewinnt. `probe/faelle.test.js` Fall 3: nach Ersetzen `[11]`, nach einem Abgleich `[]`. Gegenrichtung: `probe/faelle5.test.js`.
- **Wirkung:** 4 · **Aufwand:** klein · **Risiko für Daten:** ja
- **Vorschlag zur Behebung:** Beim Ersetzen jeder Leistung aus der Datei `geaendert` = jetzt geben und für jede, die nicht in der Datei steht, einen Vermerk in `entfernt` anlegen. Erledigt, wenn beide Fälle nach dem Abgleich den Stand der Datei zeigen.

### D4 Bricht der Abgleich nach dem Holen ab, zeigt die App das Geholte nicht.
- **Was man davon merkt:** Das Netz fällt beim Hochladen aus. Die neuen Karten und Punkte vom anderen Gerät sind gespeichert, aber nicht zu sehen, auch nach dem nächsten geglückten Abgleich nicht, erst nach einem Neustart der App. Wer auf diesem alten Bild eine Klausur ändert, überschreibt die eben geholte.
- **Beleg:** `src/core/abgleichlauf.js:217-239`: `betroffen` geht bei einem Fehler verloren, `src/ui/hintergrund.js:98-104` lädt nur nach Erfolg neu. `probe/faelle.test.js` Fall 4: angezeigt `["a"]`, gespeichert `["a","vom PC"]`, der zweite Abgleich meldet 0 geholt. `probe/faelle3.test.js` Fall 9: Abriss bei der 3. oder 4. Anfrage, Handy zeigt 2 von 3 Karten. In der Datenbank ging nichts verloren.
- **Wirkung:** 3 · **Aufwand:** klein · **Risiko für Daten:** ja (nur beim Weiterbearbeiten)
- **Vorschlag zur Behebung:** Das bereits Eingespielte auch im Fehlerfall neu laden (`betroffen` an den Fehler hängen). Erledigt, wenn Fall 4 nach dem Abbruch beide Karten anzeigt.

### D5 Die Notsicherung kann leer sein, gilt als gut und löscht beim Ersetzen alles.
- **Was man davon merkt:** Lässt sich ein Teil des Speichers nicht lesen (dafür ist die Notsicherung da), steht dieser Teil als „leer“ in der Datei, ohne Hinweis. Wer sie mit „Alles ersetzen“ einliest, verliert genau diesen Teil.
- **Beleg:** `src/core/notsicherung.js:19`: `catch (e) { daten[feld] = []; }`. `probe/faelle2.mjs`: Karten nicht lesbar, Datei hat 0 Karten, die Prüfung sagt „gut“, nach dem Ersetzen 0 statt 2 Karten (im Papierkorb, mit Kopie davor).
- **Wirkung:** 3 · **Aufwand:** klein · **Risiko für Daten:** ja
- **Vorschlag zur Behebung:** Das Feld weglassen statt leer schreiben (dann bleibt es beim Einlesen unberührt) und in der Datei vermerken, was fehlt. Erledigt, wenn derselbe Versuch beide Karten behält.

### D6 Beim Zurückholen eines Stands verschwinden Antworten und Punkte, die angeblich im Papierkorb liegen.
- **Was man davon merkt:** Die Rückfrage sagt „Der jetzige kommt in den Papierkorb“. Dort liegen aber nur Ordner, Stapel und Karten. Heutige Antworten, Punkte und Erklärungen sind weg, und der Papierkorb zeigt nichts. Retten lässt es sich über die Kopie „vor dem Ersetzen“, bei einer eingelesenen Datei auch über die mit heruntergeladene Datei; die Rückfrage beim Zurückholen nennt das nicht.
- **Beleg:** `src/ui/einstellungen/Kopien.jsx:35-36`, `Daten.jsx:72`, `papierkorbLesen` in `src/core/bestand/zurueckholen.js`. `probe/faelle4.test.js` Fall 11: Antworten, Punkte, Erklärungen von 1 auf 0, Papierkorb 0.
- **Wirkung:** 2 · **Aufwand:** klein · **Risiko für Daten:** ja
- **Vorschlag zur Behebung:** Den Satz berichtigen: Was seither dazukam, geht verloren; der jetzige Stand liegt unter „Kopien auf diesem Gerät“. Erledigt, wenn die Rückfrage das so sagt.

### D7 Eine sehr alte Sicherungsdatei behält beim Einlesen die alte Kartenform.
- **Was man davon merkt:** Karten aus einer Datei von vor dem 9.12. zeigen Lücken als `{{…}}` im Wortlaut.
- **Beleg:** `src/core/bestand/kopie.js` (`ausSicherung`) lässt die Umstellungen aus `migrationen.js` nicht auf Eingelesenes laufen, `datenFassung` steht nicht in der Datei. `probe/faelle2.mjs`: Art bleibt „frei“ auch nach Neustart.
- **Wirkung:** 1 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Die Umstellungen auf die eingelesenen Sätze anwenden. Erledigt, wenn die alte Datei einen Lückentext ergibt.

## Fall → Ergebnis

| Fall | Ergebnis |
|---|---|
| Zwei Geräte: Klausuren, Erklärungen, Rechenweg | Verlust (D2) |
| Zwei Geräte: Lernzeit | beide Blöcke bleiben |
| Zwei Geräte: offene Runde | die jüngere gilt, wie in Regel 217 |
| Zwei Geräte: Einstellungen | werden nicht abgeglichen, jedes Gerät behält seine (schon unter „D Umzug“ bekannt) |
| Zwei Geräte: Aufnahme derselben Seite | die jüngere gilt |
| Punkte eintragen, während der Abgleich läuft | örtlich kurz verdrängt, der nächste Abgleich führt beide zusammen |
| Abgleich reißt ab (bei Anfrage 1 bis 10) | Speicher auf beiden Geräten vollständig; Anzeige teils veraltet (D4) |
| Abrufen nach abgebrochenem Abgleich | beide Antworten stecken im Termin |
| Gebaute App: Reiter stürzt 0 bis 50 ms nach dem Bewerten ab (6 Läufe) | Antwort und Termin gespeichert und passend, Runde an der nächsten Karte |
| Gebaute App: Browser hart beendet 0 bis 50 ms nach dem Bewerten (6 Läufe) | Antwort und Termin gespeichert und passend; die Runde stand noch vor dem Tipp, und Abrufen begann danach eine neue Runde (siehe „Nicht belegt“) |
| Gebaute App: Browser hart beendet nach der Einschätzung, vor der Bewertung (2 Läufe) | nichts verbucht, richtig; Abrufen begann eine neue Runde (siehe „Nicht belegt“) |
| Gebaute App: Karte im Editor tippen, dann beendet | 100 ms nach dem letzten Zeichen: Getipptes weg; nach 700 ms: da; Seite regulär geschlossen: da. Gespeichert wird nach einer halben Sekunde Ruhe (`bearbeiten/kartentexte.js`) |
| Gebaute App: Punkte eintragen, 0 bis 200 ms nach dem Tipp beendet (5 Läufe) | Eintrag jedes Mal da |
| Einspielen bricht mittendrin ab | Stand unverändert |
| Speicher voll beim Bewerten | Meldung erscheint; Antwort sichtbar, aber nicht gespeichert |
| Speicher voll beim Einspielen | Abbruch, Stand unverändert |
| Uhr vor und zurück, Bewerten | Absturz (D1) |
| Uhr einen Tag vor, anderes Gerät ändert später dasselbe Feld | die falsche Uhr gewinnt; die andere Fassung ist zurückholbar (Regel 42) |
| Tageswechsel 4 Uhr, 25.10. und 28.3. (Europe/Berlin) | richtig |
| Zeitzone gewechselt | nicht durchgespielt; Lerntage rechnen nach der jeweiligen Ortszeit |
| Alte Sicherung in neuer Fassung | liest ein, alte Kartenform bleibt (D7) |
| Neuere Fassung der Datei, unvollständige Datei | wird abgelehnt |
| Zweimal dieselbe Datei dazulegen | keine Verdopplung |
| Stand zurückholen mit Cloud | D3, D6 |
| Notsicherung bei Lesefehler | D5 |
| Umbau der Datenbank bei zweitem offenem Fenster | Meldung „noch offen“, nach dem Schließen vollständig, Kopie „umbau“ angelegt |
| Cloud mit wolke.sql vor Fassung 8 | alle 20 Prüfungen aus `zweigeraete.test.js` bestehen gegen den so veränderten Nachbau |

## Geprüft und in Ordnung

- Ältere `wolke.sql`: Tabelle und Schreibfunktion, die die App braucht, sind gleich geblieben (Vergleich beider Fassungen). Die fehlende Frage nach dem zweiten Faktor wird richtig übergangen, angeboten wird er dort nicht. Nicht an einem echten Postgres nachgespielt.
- Abriss des Abgleichs: Ausgang und Marke halten, nichts geht dauerhaft verloren.
- Einlesen in einem Zug, Abbruch und voller Speicher lassen den Stand unverändert.
- Dazulegen, Prüfung der Datei, Lerntag an der Zeitumstellung, Umbau mit zwei Fenstern.

## Für andere Bereiche

- Tempo: `kopieAblegen` in `db.js` liest beim Aufräumen alle abgelegten Kopien ganz ein (bis zu 15 volle Bestände). Nicht gemessen.
- Verständlichkeit: Dass Einstellungen (auch eigene Planerwerte und das Tageslimit) nicht mitgehen, sagt die Hilfe zum Abgleich nicht.

## Nicht prüfbar

- Echtes Supabase, Safari am iPhone (Schließen mitten im Schreiben, Speicher räumen).

## Nicht belegt

- Eine gelöschte und aus der Sicherung zurückgeholte Aufnahme dürfte beim Abgleich des anderen Geräts droben wieder gelöscht werden (`medienPlan`, nur gelesen).
- Nach hartem Beenden des ganzen Browsers setzt die Runde nicht fort. Gesehen in Chromium ohne Fenster; nach Neuladen, regulärem Schließen und Absturz nur des Reiters stimmt sie. Vermutung: Der Browser hat den schnellen Speicher (`localStorage`) noch nicht geschrieben, und die Kopie aus der Datenbank kommt für die Startseite zu spät (`ui/stellen.js`, `ui/start/Tagesfrage.jsx`). Ob das am iPhone vorkommt, ist offen. Skripte: `probe/schliessen.mjs`, `probe/neustart.mjs`.
