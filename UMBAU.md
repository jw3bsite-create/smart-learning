# Umbau: Unterbau und neues Design

Zwei Aufträge vom 22.12.2026: der Unterbau (Daten, Sicherheit, Code, Tempo) und das neue
Design nach den Vorlagen des Nutzers. Diese Datei reicht einer neuen Sitzung zum
Weiterarbeiten und wird nach jedem Schritt nachgeführt.

**Stand:** Bereich Daten ist seit dem 22.12.2026 online. Das neue Design entsteht auf dem
Zweig; der Abschnitt „Neues Design“ unten sagt, was fertig ist.
**Sicherung:** Tag `sicherung-2026-12-22-vor-neuem-design` (nur lokal), Commit `d3b91cb` (main).
**Zweig:** `claude/quirky-ride-hg8coz`.
**Veröffentlichen:** das neue Design erst, wenn alles fertig ist und der Nutzer Ja sagt.
**Sicherheit:** Offene Funde stehen nicht hier, weil das Repo öffentlich ist. Sie wurden im
Chat berichtet und kommen erst nach der Behebung in eine Datei.

**Reihenfolge danach:** alles gebaut. Offen: Fassung 8 von `wolke.sql` beim Nutzer (Klickliste in
`notizen/Aufgaben`), ungenutzter Code (Liste unten, erst nach Rückfrage), Veröffentlichen nach dem Ja.
**Je Schritt:** Verhalten vorher in Prüfungen festhalten, umbauen, Lint, `npm test`, Oberflächentest,
Bilder neben die Vorlage legen. Nur erfundene Konten und Beispieldaten.
**Wechsel geprüft (23.12.2026):** die Online-Fassung mit vollem Beispielbestand geöffnet, dann auf den
Zweig gewechselt, über den Dienst-Arbeiter und „Neu laden“, am Handy und am PC: alle Ablagen gleich, keine Fehler.

## Neues Design: Plan

Go des Nutzers am 22.12.2026, mit diesen Entscheidungen:

1. Durchbauen, ohne nach jeder Seite auf ein Ja zu warten; Fragen am Ende gesammelt.
2. Alte Erscheinungsbilder, Dichte, Breite, Rundung, Zeilenabstand und Kartenhöhe entfallen.
   Alle Geräte beginnen mit Tiefsee.
3. „Genug für heute“ nach einer Runde in der eingestellten Größe; ist mehr fällig, steht es dabei.
4. „Neue Karten prüfen“ kommt am Ende mit (`zweck`, `zweckKlausur`, `wartet`).
5. Fehler von gestern: alles Falsche vom Vortag, heute schon Geübtes fällt heraus.
6. Die Frage der Startseite kommt aus zuletzt gelernten Stapeln, sonst aus allem Fälligen.
7. „Lieber tippen“ gilt für die eine Karte. „Aus dem Heft nehmen“ ist neu: weg, bis wieder falsch.

**Aufbau:** Die Rechnung liegt in `src/core` (`aussehen.js`, `lote.js`, `startseite.js` …), jede
Seite hat ein eigenes Stilblatt unter `src/ui/stil/`. Das alte `stil.css` ist seit
dem 23.12.2026 weg.

**Probeseite:** `sh werkzeug/probe/bauen.sh` baut Anchor mit erfundenem Bestand nach `dist-probe`. Sie liegt
als private Seite bei claude.ai (die Adresse steht im Chat) und wird nach größeren Schritten erneuert.

| Nr. | Schritt | Stand |
|---|---|---|
| 1 | Grundlage: Farben, Schriften, Leiste, Bausteine |  fertig |
| 2 | Startseite |  fertig |
| 3 | Abrufen mit Ende |  fertig |
| 4 | Stapel und Stapelseite |  fertig |
| 5 | Fächer |  fertig |
| 6 | Punkte |  fertig |
| 7 | Mehr, Einstellungen, Fehlerheft, Papierkorb |  fertig |
| 8 | PC | fertig |
| 9 | Seiten ohne Vorlage | fertig |
| 10 | Neue Karten prüfen | fertig |
| 11 | Alten Stil entfernen, CLAUDE.md und DESIGN.md nachführen | fertig |

## Neues Design: jede Funktion und ihr Ort

Aus dem heutigen Code zusammengestellt. ✓ heißt: im neuen Aussehen gebaut und geprüft.

**Startseite**
- [x] Abi-Ziel und Halbjahr mit Erreicht, Verschenkt, Hochrechnung, Ziel → Zielbalken oben, Tipp öffnet Punkte
- [x] Lernsnack: Einschätzung im Kopf, tippen, aufdecken, Kernpunkte, bewerten, Rückgängig → Frage der Startseite
- [x] Größe des Snacks (5/10/20/ohne Ende) → Einstellungen, Lernen, „Karten je Runde“
- [x] Nachprüfung „sicher, aber falsch“ (gestern, vor einer Woche) → geht auf in „Fehler von gestern“; die Wochenprüfung unter Vorschläge
- [x] Zuletzt gelernt, Weitermachen mit Stelle (Karteikarten, Abrufen, Stapel) → Weitermachen, höchstens fünf Karten
- [x] Offene Runde → Leiste „Fortsetzen“
- [x] Zuletzt gelernte Fächer → Fächer mit Punkt
- [x] Nächste Prüfungen → Klausurkarte in Weitermachen, Fächer, Kalender
- [x] Reaktionsgleichung: Stufen, Hinweise, Lösungsweg, Erklärung, gelöst je Tag → Gleichung des Tages
- [x] Vorschläge → Vorschläge
- [x] Lernzeit, Abrufe, Strähne mit Mindesttag und Ruhetagen → Lernwoche
- [x] Begrüßung für neue Nutzer, Beispieldaten laden → leerer Zustand
- [x] Umzugshinweis (PC) → Vorschläge
- [x] Glocke mit Mitteilungen → Mehr, oberste Zeile

**Abrufen**
- [x] Alles, Fach, Ordner, Stapel, ganzer Stapel, Brücke, Endspurt, Startkarte → Anker, Anker halten, Fach, Stapel
- [x] Rundengröße 5/10/20/ohne Ende → Anker halten, Ende der Runde, Einstellungen
- [x] Fächerwahl vor der Runde → Anker halten
- [x] Tippen, im Kopf, Ein-Tipp-Einschätzung, Weiterschreiben → Abrufen
- [x] Rechenweg in Schritten, Notiz zum falschen Schritt → erscheinen mit dem Antwortfeld
- [x] Lückentext, Bilder, Bildmasken mit Feldern, Vergrößern, Formeln, Zeichenleiste → Abrufen
- [x] Kernpunkte abhaken mit Vorbelegung → Lösung
- [x] Bewerten mit Abstand, „Leicht“ nach den Regeln, Tippschutz → Bewertungspille
- [x] Innehalten nach „sicher, aber falsch“, „Warum lag ich falsch?“ → Lösung, Meldung unten
- [x] Problemkarte: zerlegen, Merkhilfe → Meldung unten
- [x] Rückgängig, Bewertungen dieser Runde ändern → Meldung unten, drei Punkte
- [x] Vorlesen, Stern, Aufnahme, Bearbeiten, Kommt nicht dran, Tastenkürzel, Einstellungen → drei Punkte
- [x] Hinweis nach zehn Sekunden → unter der Frage
- [x] Runde fortsetzen, mehrere offene Runden, Vorsprung aus dem Snack → Leiste „Fortsetzen“
- [x] Ende: Fazit in Tagen, noch eine Runde, weitermachen mit neuen oder vorgezogenen, morgen wartet → Ende

**Stapel und Karten**
- [x] Alle Stapel, Heute dran, Filter nach Fach, ohne Fach, Sortierung → Stapel
- [x] Ordnerbaum mit Unterordnern, umbenennen, verschieben, auflösen → Mehr, Ordner; Stapel, Filter
- [x] Suche über Stapel und Karten → Lupe bei Stapeln und Mehr
- [x] Mehrfachauswahl von Karten (verschieben, kopieren, löschen) → drei Punkte; Stapel einzeln über Gedrückthalten
- [x] Tiefenprofil → Linien
- [x] Übungsmodi Karteikarten, Lernen, Schreiben, Buchstabieren, Test, Zuordnen, Meteor, Thema, Aufgaben → Karteikarten groß, alle übrigen hinter „Anders üben“
- [x] Ganzen Stapel abrufen, vorab abfragen → „Anders üben“
- [x] Entwürfe mit eigener Antwort → Neue Karten prüfen, zusammen mit allem Eingelesenen; neu: fürs Abi, nur bis zur Klausur, weg
- [x] Stapelmenü: bearbeiten, umbenennen, Fach, Ordner, ruhen lassen, zusammenführen, Datei, drucken, löschen → drei Punkte
- [x] Abschnitte, nur einen Abschnitt üben → Kartenliste
- [x] Karte ansehen, bearbeiten, Stern, vorlesen, abhaken, löschen mit Rückgängig → Zeile aufklappen
- [x] Bearbeiten: Zeilen, Kernpunkt, Lückenhilfe, Formeln, Bilder, Masken, Diagramm, Ton, Hinweis, Pflichtbegriffe, Arten, Richtung, Ziehen, Überschriften → Bearbeiten
- [x] Einlesen: Text, Quizlet, Datei, Bild, Stapeldatei, Sprachmodell, Durchsicht → Erstellen
- [x] Herkunft Fach, Ordner → Stapelkopf

**Fächer und Prüfungen**
- [x] Fachliste mit heute, Klausurtermin, umordnen → Brieftasche; umordnen im Fachmenü
- [x] Ausblick 30 Tage, Rückstau, Tageslage, Fächer ohne Karten → Kalender
- [x] Fachseite: abrufen, Auswahl, Ordner, Stapel, neue Karten, Klausuren, Kalenderausfuhr, Endspurt, Pensum → Fach
- [x] Kalibrierung je Fach → Einschätzung
- [x] Fach: Name, Farbe, Ziel-Retention, Tageslimit, Priorität, löschen → drei Punkte
- [x] Prüfungen auf Zeit mit Kriterien und Rückmeldung → Mehr, Prüfungen

**Punkte**
- [x] Halbjahre, Fächer, Leistungen, Sorten, Gewichte, Endpunkte, eingeklammert, ausstehend → Punkte
- [x] Ziele, Hochrechnung, verschenkt, Bedarf, nächste Arbeit → Punkte
- [x] Probe-Modus → Säulen ziehen
- [x] Verhältnis schriftlich zu mündlich, Anzeige gerundet oder genau → Balken Gewichtung, drei Punkte

**Mehr**
- [x] Fehlerheft: Zeitraum, Fach, sicher aber falsch, stillgelegt, abfragen → Fehlerheft
- [x] Kalibrierung, Behaltenskurve → Einschätzung
- [x] Fortschritt: Wochenbild, Lernzeit, drei Monate, Strähne, Auswertung der Maßnahmen, Vorschläge → Fortschritt
- [x] Erklären mit Fassungen und Lücken, Fragen, Härtetest, Fehler abfragen → Anders lernen
- [x] Papierkorb mit Ansehen, Probelauf, Zurückholen, Leeren → Papierkorb
- [x] Einstellungen: Lernen, Stimme, Erinnerung, Aussehen, Cloud, Daten, Erweitert, Fragen zur App → Einstellungen
- [x] Anmeldung, Einladungen, Konto löschen, Kontowechsel → Cloud und Geräte
- [x] Sicherung, Einlesen, automatische Kopien, Unterlegenes zurückholen, Umzug → Daten und Sicherung
- [x] Quizlet-Knopf, Sprachmodell → Erweitert; Planer-Parameter → Auswertung; Prompt für Gleichungen → Einstellungen, Lernen

**Überall**
- [x] Tastenkürzel (Alt+N, Alt+E, F, Kürzel der Modi), Maustasten zurück → bleiben
- [x] Meldungen: Speichern misslungen, neue Fassung, Abgleich → Meldung unten
- [x] Ruhige Oberfläche, Erklärtexte → Einstellungen, Aussehen
- [x] Eigene Schriften → Einstellungen, Aussehen, Schrift der Fragen

## Messwerte

Chromium, Handymaß 390 × 844, gebaute App, Beispieldaten. Kein echtes iPhone.
„Gedrosselt“ heißt Rechner 4-fach langsamer; der Speicher wird dabei nicht gebremst.

„Vorher“ und „nachher“ am 23.12.2026 auf demselben Rechner nacheinander gemessen, vorher ist der
Stand vor dem Umbau (Tag `sicherung-2026-12-22-vor-umbau`). Nachmessen: `node
test-oberflaeche/tempo.mjs klein gross [--bremse=4]`. Groß heißt 10.000 Karten und gut 50.000 Antworten.

| Was | Vorher | Nachher | Vorher, gedrosselt | Nachher, gedrosselt |
|---|---|---|---|---|
| Start bis zur ersten Frage | 246 ms | **121 ms** | 435 ms | 388 ms |
| … groß | 3.879 ms | **836 ms** | 4.061 ms | **1.273 ms** |
| Bewerten bis zur nächsten Karte | 36 ms | 19 ms | 52 ms | 25 ms |
| … groß (längstes) | 57 ms (174) | 16 ms (33) | 131 ms (151) | 80 ms (141) |
| Stapel öffnen | 13 ms | 33 ms | 52 ms | 61 ms |
| … groß | 92 ms | 33 ms | 352 ms | 133 ms |
| Alle Stapel, groß (198 Stapel) | – | 146 ms, davor 296 | – | 481 ms, davor 657 |
| Taste beim Bearbeiten | 17–20 ms (22.12.) | 1 ms | – | 4 ms |
| Startpaket, gepackt | 262 KB | 212 KB | | |
| Größte Komponente | 2109 Zeilen | 289 Zeilen | | |
| CLAUDE.md | 1912 Zeilen | 227 Zeilen, dazu je Bereich eine Datei | | |
| Prüfungen | 857, Oberfläche 9 Bereiche | 990, Cloud 109, Oberfläche 18 Bereiche | | |

Was geholfen hat: Die Antworten kommen beim Start in zwei Teilen (Regel 243), nach alten Grabsteinen
wird wöchentlich statt bei jedem Start gesucht, die neuen Karten von heute zählt die Stapelübersicht
einmal statt je Stapel, Gleichungen, Beispieldaten und das Sichern als Datei laden erst bei Bedarf.
Einen kleinen Stapel zu öffnen dauert 20 ms länger, weil die Seite mehr zeigt; das ist ein Bild.

## Daten: nachgestellt (Stand vor dem Umbau)

Zwei Geräte gegen einen nachgebauten Server, echter Code aus `cloud.js`, `db.js`, `bestand.js`.

| Fall | Heute |
|---|---|
| Punkte, dasselbe Fach, beide ohne Netz | gut (Regel 148) |
| Punkte, Fach auf beiden Geräten getrennt angelegt | **doppeltes Fach** |
| Karte: vorn am Handy, hinten am PC geändert | **Vorderseite weg** |
| Änderung, während der Abgleich lädt | **von Älterem überschrieben** |
| Erstes Holen von 3000 Karten, während ein anderes Gerät 40 ändert | **40 fehlen**, auch nach drei Abgleichen |
| Sicherung dazulegen, dann abgleichen | **kommt am anderen Gerät nie an** |
| Dieselbe Karte auf beiden abgerufen | Antworten vollständig, **Lernstand kennt nur eine Seite** |
| Stapel hier gelöscht, dort Karte ergänzt | **Karte ohne Stapel** |
| Geräteuhr eine Stunde vor, dann gestellt | Neues kommt erst mit dem übernächsten Abgleich an |

- **Wiederherstellen:** Karten, Lernstände, Antworten vollständig und gleich. **Alle Bilder und
  Aufnahmen fehlen danach, ohne Meldung** (11 von 11): Die Inhaltsregel (153) sperrt
  `fetch("data:…")` in `ausSicherung`. Die Bilder stehen heil in der Datei.
- **Texterkennung:** Dieselbe Regel sperrt fremde Skripte im Worker; Tesseract lädt seines von
  einem CDN. Nachgestellt mit einem Ersatzskript: mit Regel gesperrt, ohne geladen.
- **Unsinnige Sicherungsdatei:** Drei von vier Proben ließen danach Seiten abstürzen, auch nach
  dem Neuladen.
- **Mehrere Runden:** erledigt (212), aber höchstens drei, nur am selben Lerntag, nur im Gerät.
- **Stelle der Karteikarten:** übersteht die Nacht (193), nicht aber eine neue oder abgehakte
  Karte, und sie bleibt im Gerät.
- **Installationswarnung:** Sie fragt nur, ob der Speicher als dauerhaft gilt, nicht, ob Anchor
  als App läuft (`Einstellungen.jsx`, um Zeile 1580).

## Daten: gebaut (22.12.2026)

Alle Fälle der Tabelle oben gehen jetzt gut aus (`test/zweigeraete.test.js`: 15 feste Fälle und
Zufallsläufe mit drei Geräten, `SAATEN=1,2,3` wählt andere). Einzelheiten: CLAUDE.md, Regeln 215 bis 218.

- **Schemafassung 8:** `stellen` (mit abgeglichen), `ueberholt` (90 Tage, nur im Gerät) und,
  im Vorschlag noch nicht genannt, `ausgang` (nur im Gerät: was noch hochgeladen werden muss).
  Vor der Umstellung legt die App von selbst eine Kopie an, nachgesehen im Bildvergleich.
- **Wiederherstellen** an der gebauten App, gleiches und leeres Gerät: alles da, 11 von 11 Bildern.
- **Stelle und Runden** überstehen die Nacht und kommen aus der Datenbank zurück.
- **Installationswarnung** nur noch, wenn Anchor nicht als App läuft. Am iPhone selbst nicht prüfbar.
- **Texterkennung** in der gebauten App: Bild mit Vokabelliste ergibt drei Karten.
- **Bildvergleich:** 124 Bilder (Handy und Rechner, hell und dunkel). Einzige Abweichung ist die
  Zahl der automatischen Kopien unter „Daten“, 2 statt 1.
- **Veröffentlicht** am 22.12.2026 nach dem Go des Nutzers; `/alt/` ist damit entfallen.
  Ein Zurück auf den Stand davor ginge nur mit der Kopie oder einer Sicherungsdatei.

## Nicht mehr gebraucht (Kandidaten, nichts entfernt)

Alles im Kern, von der App nirgends aufgerufen, am 23.12.2026 geprüft. Manche haben noch eigene
Prüfungen, die mit wegfielen. An den gespeicherten Daten ändert das Entfernen nichts.

- Alter Fächerplan: `baueRunde`, `frageArt`, `faelligZaehlen`, `rundeStand`, `bekannteFaecher`, `punkteZuLernfach`.
- Alte Anzeigen: `rundenFazit`, `fazitInWorten`, `zeitraeume`, `dauerKurz`, `abstandLang`, `LEERLAUF_TEXT`,
  `KONFIDENZ_NAMEN`, `ZUSTAENDE`, `PUNKT`, `noteText`, `punkteStufe`, `behaltenJeFach`, `kartenInFolge`,
  `uebungsAnteile`, `herkunftVon`, `umfangDerErklaerung`, `retentionVorschlaege`, `offeneKarteikarten`, `ZULETZT_EREIGNIS`.
- Bilder und Ton: `bildAblegen`, `bildBlob`, `alleBilder`, `verpixeltSetzen`, `kloetzchen`, `istTon`, `tonKopien`.
- Sonstiges: `zuUebernehmen`, `notenGeaendert`, `kontoGebunden`, `bruch`, `rateTrenner`, `baueBaum`,
  `neuesFormat`, `FORMAT_VORLAGEN`, `ersteFamilie`, `formelStimmt`.

## Entscheidungen (Nutzer, 22.12.2026: „Plan wie empfohlen“)

1. GitHub-Verlauf bereinigen, dafür main überschreiben.
2. Schemafassung 8 mit den neuen Ablagen.
3. Alte Fassung, wirkungslose Einstellungen und ungenutzten Code entfernen; **die genaue Liste
   vorher zeigen**.
4. Drei Kartenfelder: `zweck` (`abi` | `klausur`), `zweckKlausur` (Kennung der Klausur, nach deren
   Tag kommt die Karte nicht mehr dran), `wartet` (seit wann, woher). Aussortiert ist das
   vorhandene `nichtRelevant`. Fehlt alles, bleibt die Karte unverändert im Plan.
5. Auch Karten aus Quizlet und eingefügtem Text warten, nur selbst Getipptes nicht.
   Eingeschaltet wird das Warten erst mit der Seite zum Durchsehen.
6. Abrufen an einem späteren Tag: erst die offene Karte, dann der neue Tagesplan.
7. Zweiter Faktor: jetzt die Logik, sichtbar mit der neuen Oberfläche.
8. Veröffentlicht wird nach jedem Bereich einzeln, jedes Mal erst nach einem Ja.
