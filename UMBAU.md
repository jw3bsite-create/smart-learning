# Umbau „unter der Oberfläche“

Auftrag vom 22.12.2026 (zweite Fassung, ersetzt die vom selben Morgen): Daten, Sicherheit,
Code und Tempo. **Aussehen, Anordnung und Texte bleiben, wie sie sind.** Diese Datei reicht
einer neuen Sitzung zum Weiterarbeiten und wird nach jedem Schritt nachgeführt.

**Stand:** Schritt 2 (ansehen, nachprüfen) fertig. Am Code der App ist nichts geändert.
Es fehlt das Ja des Nutzers.
**Sicherung:** Commit `1cf869a` (main). **Zweig:** `claude/quirky-ride-hg8coz`.
**Veröffentlichen:** nur nach ausdrücklichem Ja (geht hier der Regel in CLAUDE.md vor).
**Sicherheit:** Offene Funde stehen nicht hier, weil das Repo öffentlich ist. Sie wurden im
Chat berichtet und kommen erst nach der Behebung in eine Datei.

**Reihenfolge:** Daten, kritische Lücken, Code, Tempo, Kartenlogik, restliche Sicherheit.
**Je Schritt:** Verhalten vorher in Prüfungen festhalten, umbauen, Lint, `no-undef`, `npm test`,
Oberflächentest, Bilder vorher und nachher vergleichen. Nur erfundene Konten und Beispieldaten.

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

## Daten: nachgestellt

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

## Vorschläge, warten auf das Ja

- **Schemafassung 8** (`db.js`): `stellen` (Stelle je Stapel und offene Runden, mit abgeglichen)
  und `ueberholt` (unterlegene Fassungen eines Eintrags, 90 Tage, nur im Gerät).
- **Felder an Einträgen**, ohne Fassung: `feldzeit` (Änderungszeit je Feld).
- **Kartenlogik**, Felder an der Karte, ohne Fassung: `zweck` (`abi` | `klausur`), `zweckKlausur`
  (Kennung der Klausur), `wartet` (seit wann, woher). Aussortiert ist das vorhandene
  `nichtRelevant`. Fehlt alles, bleibt die Karte wie heute im Plan. „Wartet“ wird erst
  eingeschaltet, wenn die Seite zum Durchsehen da ist; sonst kämen neue Karten nie dran.

## Nicht mehr gebraucht (Kandidaten, nichts entfernt)

- Alte Fassung `/alt/`: `Fassung.jsx`, `alte-fassung.sh`, `alte-fassung.patch`, Ablaufschritt.
- Einstellungen ohne Wirkung: `stapelOben`, `startseiteModus`, `erstellen`, `navGroesse`, `verlaufPfeile`.
- Nirgends benutzt: `StartKarten`, `ZielStreifen`, `ZielZeile`, `useAnordnung`, `ModusLeiste`,
  `naechsterWeg`, `neuesFormat`, `FORMAT_VORLAGEN`, `kontoGebunden`, `bildAblegen`, `bildBlob`,
  `alleBilder`, `behaltenJeFach`; dazu etwa 40 CSS-Klassen (jede vor dem Entfernen einzeln prüfen).
- Nur noch in Prüfungen: `baueRunde`, `frageArt`, `faelligZaehlen` (alter Fächerplan), `verpixeltSetzen`, `kloetzchen`.

## Entscheidungen

Noch keine. Die Fragen stehen im Chat vom 22.12.2026.
