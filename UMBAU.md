# Umbau „unter der Oberfläche“

Auftrag vom 22.12.2026 (zweite Fassung, ersetzt die vom selben Morgen): Daten, Sicherheit,
Code und Tempo. **Aussehen, Anordnung und Texte bleiben, wie sie sind.** Diese Datei reicht
einer neuen Sitzung zum Weiterarbeiten und wird nach jedem Schritt nachgeführt.

**Stand:** Bereich 1 (Daten) gebaut und geprüft, liegt auf dem Zweig, **nicht veröffentlicht**.
Als Nächstes: kritische Lücken.
**Sicherung:** Commit `b881fa0` (main). **Zweig:** `claude/quirky-ride-hg8coz`.
**Veröffentlichen:** nur nach ausdrücklichem Ja (geht hier der Regel in CLAUDE.md vor).
**Sicherheit:** Offene Funde stehen nicht hier, weil das Repo öffentlich ist. Sie wurden im
Chat berichtet und kommen erst nach der Behebung in eine Datei.

**Reihenfolge:** Daten, kritische Lücken, Code, Tempo, Kartenlogik, restliche Sicherheit.
**Je Schritt:** Verhalten vorher in Prüfungen festhalten, umbauen, Lint, `npm test`, Oberflächentest,
Bilder vergleichen (`node test-oberflaeche/vergleich.mjs <dist-alt> <dist-neu> <ordner>`). Nur erfundene Konten und Beispieldaten.

## Messwerte

Chromium, Handymaß 390 × 844, gebaute App, Beispieldaten. Kein echtes iPhone.
„Gedrosselt“ heißt Rechner 4-fach langsamer; der Speicher wird dabei nicht gebremst.

| Was | 22.12.2026 | Nachher |
|---|---|---|
| Start bis zur ersten Frage | 0,36 s, gedrosselt 0,6 s | |
| … mit 10.000 Karten, knapp 50.000 Antworten | **5,9 s**, gedrosselt 6,2 s | |
| Bewerten bis zur nächsten Karte | 35 ms, gedrosselt 69 ms | |
| … mit 10.000 Karten | 92 ms (einmal 957), gedrosselt 271 ms | |
| Stapel öffnen | 21 ms, gedrosselt 86 ms | |
| … mit 10.000 Karten | 140 ms, gedrosselt 485 ms | |
| Taste im Abrufen (Entwicklungsserver) | etwa 2 ms | |
| Taste im Editor (Entwicklungsserver) | 17–20 ms, etwa 700 Bauteile neu | |
| Größte Datei / größte Komponente | stil.css 2746, Einstellungen 2109 / Abrufen 1679 Zeilen | |
| CLAUDE.md | 1912 Zeilen, 130 KB | |
| Prüfungen | 857, Oberfläche 9 von 9 | |

Beim langsamen Start wartet die App fast nur auf die Datenbank (3,9 von 4,6 s Leerlauf im
Profil): Sie liest jede Antwort, ehe die erste Seite steht.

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
- **Offen:** `/alt/` kann eine Datenbank der Fassung 8 nicht öffnen und muss mit diesem Bereich
  entfallen. Ein Zurück auf den Stand davor ginge nur mit der Kopie oder einer Sicherungsdatei.

## Nicht mehr gebraucht (Kandidaten, nichts entfernt)

- Alte Fassung `/alt/`: `Fassung.jsx`, `alte-fassung.sh`, `alte-fassung.patch`, Ablaufschritt.
- Einstellungen ohne Wirkung: `stapelOben`, `startseiteModus`, `erstellen`, `navGroesse`, `verlaufPfeile`.
- Nirgends benutzt: `StartKarten`, `ZielStreifen`, `ZielZeile`, `useAnordnung`, `ModusLeiste`,
  `naechsterWeg`, `neuesFormat`, `FORMAT_VORLAGEN`, `kontoGebunden`, `bildAblegen`, `bildBlob`,
  `alleBilder`, `behaltenJeFach`; dazu etwa 40 CSS-Klassen (jede vor dem Entfernen einzeln prüfen).
- Nur noch in Prüfungen: `baueRunde`, `frageArt`, `faelligZaehlen` (alter Fächerplan), `verpixeltSetzen`, `kloetzchen`.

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
