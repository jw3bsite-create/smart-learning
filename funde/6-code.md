# Funde Bereich Code und Tempo (Agent 6)

Stand 24.12.2026. Gemessen an der gebauten App in Chromium am Handymaß auf einem Rechner mit vier Kernen, auf dem andere Prüfer mitliefen (Last 0,0 bis 2,7). Kein echtes iPhone. „Gebremst“ heißt Rechenwerk 4-fach langsamer. „Groß“ heißt rund 10.000 Karten und 60.000 Antworten (erfundener Bestand).

## Messwerte

| Was | klein | groß | klein, gebremst | groß, gebremst | 23.12. (UMBAU.md), groß / gebremst |
|---|---|---|---|---|---|
| Start bis zur Frage | 105 ms | 810 ms | 252 ms | 1.004 ms | 836 / 1.273 ms |
| Stapel öffnen | 29 ms | 31 ms | 55 ms | 77 ms | 33 / 133 ms |
| Alle Stapel öffnen | 3 ms | 122 ms | 11 ms | 8 ms (vorgezeichnet) | 146 / 481 ms |
| Bewerten im Abrufen | 8 ms | 19 ms | 24 ms | 73 ms, längstes 111 ms | 16 / 80 ms |
| Bewerten auf der Startseite (längste Aufgabe) | – | 59–79 ms | – | 260–327 ms, dazu 1 s später noch einmal rund 200 ms | nicht gemessen |
| Taste beim Bearbeiten | 1 ms | 1 ms | 2 ms | 4 ms | 1 / 4 ms |
| Auswertung öffnen | – | 222 ms | – | 1.324 ms | nicht gemessen |
| Suche, 9 Zeichen tippen, lange Aufgaben | – | 0 | – | 0 | nicht gemessen |
| Fortschritt, Einschätzung, Fehlerheft, Punkte, Papierkorb, Hilfe | – | unter 40 ms | – | unter 160 ms (waren zum Teil schon vorgezeichnet) | nicht gemessen |

| Paket | roh | gepackt |
|---|---|---|
| Startpaket Skript | 762 KB | 259 KB (davon react-dom der größte Brocken, rund 205 KB roh) |
| Startpaket Stil | 138 KB | 29 KB |
| Cloud-Baustein (supabase, nur mit Cloud) | 214 KB | 55 KB |
| Formel-Editor (mathlive, erst bei Bedarf) | 806 KB | 218 KB |
| Vorrat auf dem iPhone, 153 Dateien | 4,3 MB | rund 2,2 MB je neuer Fassung |

Das Startpaket ist größer als die 212 KB in UMBAU.md; schon der Stand vom Tag jener Messung (00e2348) baut mit 238 KB Skript und 27 KB Stil. Beim Start selbst merkt man das nicht.

Speicher nach 50 Runden durch 15 Seiten (750 Wechsel): 9,7 auf 12,2 MB, DOM-Knoten und Horcher unverändert (1845 / 404). Kein Leck.

## Funde

### T1 Die tägliche Sicherung in die Cloud wird jeden Monat größer und bleibt irgendwann still stehen
- **Was man davon merkt:** Anfangs nichts. Einmal am Tag lädt jedes Gerät den ganzen Bestand hoch, auch unterwegs über Mobilfunk. Nach etwa ein bis zwei Jahren fleißigen Lernens sind das rund 20 MB am Tag. Bei einem gewöhnlichen Konto (nicht Verwalter) ist dann der Platz in der Cloud voll: Es entstehen keine neuen Sicherungen mehr, auch neue Bilder und Aufnahmen kommen nicht mehr auf das andere Gerät, und die App sagt zur Sicherung nichts.
- **Beleg:** `src/core/tagessicherung.js:79-96` schreibt die ganze Sicherung (ohne Bilder, ungepackt) und löscht alte erst NACH gelungenem Hochladen (Zeile 89 bricht vorher ab). `WOLKE_TAGE = 14` (Zeile 28). `src/ui/hintergrund.js:122` verschluckt den Fehler (`.catch(() => {})`). `wolke.sql:489` begrenzt den Speicher auf 300 MB, `wolke.sql:621-638` verweigert dann jedes Ablegen (Verwalter ausgenommen). Gemessen (`m/sicher.mjs` in der Kopie): 60.000 Antworten ergeben 23,5 MB; 14 mal 23,5 MB sind 329 MB. Je Antwort rund 290 Byte, gepackt rund 30 (`m/groesse.mjs`). Nicht an einer echten Cloud nachgestellt, sondern im Quelltext verfolgt. `wolkeSichern` selbst hat keine einzige Prüfung (`test/tagessicherung.test.js` prüft nur die lokale Kopie und das Aussortieren).
- **Wirkung:** 4 · **Aufwand:** klein · **Risiko für Daten:** ja
- **Vorschlag zur Behebung:** Die Sicherung gepackt hochladen (rund ein Zehntel der Größe), alte vor dem Hochladen wegräumen und ein Scheitern unter „Kopien“ anzeigen. Erledigt, wenn eine Sicherung mit 60.000 Antworten unter 3 MB bleibt und ein voller Speicher eine sichtbare Meldung gibt.

### T2 Bricht beim Holen einer neuen Fassung das Netz weg, startet die App ohne Netz nur noch weiß
- **Was man davon merkt:** Man ist kurz mit schlechtem Empfang in der App, eine neue Fassung wird nur halb geladen. Später, ohne Netz, öffnet Anchor und zeigt eine leere Fläche, obwohl es vorher offline ging.
- **Beleg:** `public/sw.js:58-64` lagert jede Datei einzeln ein und verschluckt Fehlschläge, die Einrichtung gilt trotzdem als gelungen. `public/sw.js:66-72` löscht beim Übernehmen den vollständigen alten Vorrat. Nachgestellt mit `m/swtest.mjs`: Fassung 1 mit 153 Dateien, Fassung 2 mit einem Fehler (503) bei der Hauptdatei: 152 Dateien, alter Vorrat weg, ohne Netz neu geladen: 0 Zeichen auf der Seite. Die Daten bleiben erhalten; mit Netz ist alles wieder da.
- **Wirkung:** 3 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Die neue Fassung nur gelten lassen, wenn wenigstens Seite, Hauptskript, Stil und die nachladbaren Seiten da sind (sonst Einrichtung scheitern lassen, der Browser versucht es später wieder). Erledigt, wenn `swtest.mjs` nach dem Fehler die alte Fassung offline zeigt.

### T3 Jede neue Fassung lädt ein gutes Viertel umsonst herunter
- **Was man davon merkt:** Jede Aktualisierung kostet rund 2,2 MB Datenvolumen und Platz. Davon sind rund 0,6 MB Formelschriften in alten Formaten, die weder iPhone noch PC je benutzen.
- **Beleg:** Vorrat aus `vite.config.js:42-50` enthält 40 KaTeX-Dateien `.ttf` und `.woff` (817 KB roh, 610 KB gepackt); die Stilregel nennt `.woff2` zuerst (19 Dateien, 256 KB), die jeder heutige Browser nimmt. `public/sw.js` lagert bei jeder Fassung alles neu ein, auch Unverändertes (Formel-Editor 806 KB, Schriften).
- **Wirkung:** 2 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** `.ttf` und `.woff` aus dem Vorrat nehmen und unveränderte Dateien aus dem alten Vorrat übernehmen statt neu zu laden. Erledigt, wenn die Zeile „Dienst-Arbeiter: … Dateien“ 40 weniger zeigt.

### T4 Auf der Startseite wird das Bewerten mit wachsender Historie zäher als im Abrufen
- **Was man davon merkt:** Heute mit einigen hundert Karten nichts. Nach viel Lernen reagiert die Startseite nach jeder Antwort spürbar verzögert (auf einem älteren Telefon rund eine Drittelsekunde), und eine Sekunde später hakt sie noch einmal, während man schon die nächste Frage liest.
- **Beleg:** `m/nachbewerten.mjs gross 4` und `nachbewerten-abrufen.mjs gross 4`, je vier Antworten: Startseite erste Sperre 260/287/294/327 ms, zweite Gruppe nach rund 1,2 s mit 190 bis 220 ms; im Abrufen 74 bis 94 ms und keine zweite. Ungebremst 59–79 ms. Mit 760 Karten gebremst nur 0 bis 66 ms. Ursache laut Messprofil: Die Startseite rechnet nach jeder Antwort über die ganze Historie neu (`src/ui/Startseite.jsx:62-81`, Vorschläge in `src/ui/vorschlaege.js:11`, `abrufeJeTag` ist darin der größte eigene Posten). Die zweite Sperre kommt nach 700 ms Ruhe (`src/ui/Buehne.jsx:36,181-199`): Alle verborgenen Hauptseiten werden neu gezeichnet; beim Abrufen ist das ausgesetzt (Zeile 93), bei der Runde auf der Startseite nicht.
- **Wirkung:** 2 · **Aufwand:** mittel · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Während auf der Startseite eine Runde läuft, die verborgenen Seiten ruhen lassen; die Zählungen über die Historie je Tag einmal rechnen und nur die neue Antwort dazuzählen. Erledigt, wenn beide Messungen beim großen Bestand gleich liegen.

### T5 Einmal am Tag steht die App kurz nach dem Öffnen still und legt jedes Mal eine volle Kopie ab
- **Was man davon merkt:** Bei großem Bestand reagiert die App etwa 9 bis 12 Sekunden nach dem ersten Öffnen am Tag für gut eine Sekunde kaum (älteres Telefon). Die sieben Kopien belegen zusammen grob 165 MB.
- **Beleg:** `src/ui/hintergrund.js:222-226` startet 8 s nach dem Start `lokalSichern`; `src/core/db.js` `kopieAblegen` liest alle Ablagen, schreibt sie als einen Satz und liest danach mit `getAll` alle früheren Kopien ganz, nur um die überzähligen zu finden. Gemessen (`m/sicher.mjs`, groß, gebremst): lange Aufgaben 318, 514 und 461 ms. Die 165 MB sind gerechnet (7 mal 23,5 MB), nicht gemessen.
- **Wirkung:** 2 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Beim Aufräumen nur Kennung und Zeit ansehen statt alle Kopien zu laden, und die Kopie erst in einer Ruhepause anlegen. Erledigt, wenn die längste Aufgabe dabei unter 300 ms liegt.

## Nur unschön (kein eigener Fund)

- Dateien über 600 Zeilen: `beispiel.js` 828 (Beispieldaten, stört nicht), `basis.jsx` 744 (viele kleine Bausteine, stört am ehesten), `db.js` 743, `noten.js` 729, `cloud.js` 708 (je ein Sachgebiet, stört nicht), `warteschlange.js` 633, `reaktionen-vorrat.js` 615 (Textvorrat).
- Ohne Aufrufer in der App: `model.js` `uebungsStufe` (ganz tot); nur von Prüfungen benutzt unter anderem `wirkungAlsText`, `behaltenGesamt`, `neueMehrschrittKarte`, `heuteEingefuehrt`, `folienBausteine`, `frageMit`.
- UMBAU.md nennt 212 KB Startpaket, gebaut werden heute 288 KB (Skript und Stil, gepackt).
- Der Bau meldet, dass `notsicherung.js` nicht ausgelagert wird (fest und nachgeladen zugleich eingebunden); 26 Zeilen, ohne Wirkung.

## Geprüft und in Ordnung

Start der App (klein und groß), Stapel und alle Stapel öffnen, Bewerten im Abrufen, Tippen beim Bearbeiten und in der Suche, Speicher und DOM-Knoten über 750 Seitenwechsel, Editor mit 300 Karten, gebremst (öffnen rund 0,2 s, Taste 5 ms), Zahl der Datenbankzugriffe je Antwort (rund zehn, unabhängig von der Größe), Vorladen der Seiten nach dem Start, Cloud-Baustein wird ohne Cloud nicht geladen, Abgleich schickt in Stücken zu 500.

## Für andere Bereiche

- Daten: T1 berührt Sicherung und Cloud-Kontingent und sollte dort mitentschieden werden.

## Nicht prüfbar

- Echtes iPhone und Safari (Tempo, Speichergrenzen, Verhalten des Dienst-Arbeiters).
- Speichergrenze an einer echten Cloud (T1).
- Abgleich mit sehr vielen Änderungen und das Erzeugen der Sicherungsdatei von Hand wurden nicht gestoppt; `fluessig.mjs` und `gesten.mjs` sind nicht gelaufen. Einen Kalender als eigene Seite gibt es nicht zu messen.
