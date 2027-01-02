# Anchor

Arbeitssystem für die Abiturvorbereitung 2028 (Technisches Gymnasium
Baden-Württemberg). Läuft im Browser, Daten in IndexedDB, freiwilliger Abgleich
über Supabase, freiwilliges Sprachmodell über LM Studio oder einen Anbieter.
Der Ordner und die Datenbanken heißen weiter `karteikasten` (Regel 15).

## Der Leitsatz

Die App ist kein Wissensspeicher und kein Erklärautomat. Sie zwingt zum
Abrufen und verteilt dieses Abrufen über Monate. **Alles, was das Abrufen
erleichtert, statt es zu erzwingen, ist ein Fehler, auch wenn es sich besser
anfühlt.** Wer hier etwas ändert, prüft jede Änderung an diesem Satz.

## Sprache

Antworte auf Deutsch. Kommentare, Beschriftungen und Bezeichner im Code auf
Deutsch (`karten`, `zustaende`, `abrufVerbuchen`), in gehobenem, aber schlichtem
Register, keine Anglizismen, wo es ein deutsches Wort gibt. In der Oberfläche
heißt es „Cloud“.

## Vor der Arbeit: die Regeln des Bereichs lesen

Diese Datei trägt nur, was immer gilt. **Lies vor einer Änderung die Datei ihres
Bereichs.** Jede Regel hat eine feste Nummer, der Code nennt sie (`Regel 7`,
`Fallstrick 8`; Fallstricke 1 bis 9 stehen als F1 bis F9). Neue Regeln ab 315.

| Datei | Wann |
|---|---|
| [regeln/abrufen.md](regeln/abrufen.md) | Runde, Bewertung, Wiedervorlage, Planer, Zählungen, Strähne, Lernzeit |
| [regeln/uebungen.md](regeln/uebungen.md) | Karteikarten, Lernen, Test …, Schnellrunde, Fehlerheft, Erklären, Prüfungen |
| [regeln/karten.md](regeln/karten.md) | Kartenarten, Editor, Bilder, Ton, Einlesen, Papierkorb |
| [regeln/daten.md](regeln/daten.md) | Speichern, Sicherung, Abgleich, Cloud, Konto, Sicherheit |
| [regeln/punkte.md](regeln/punkte.md) | Fächer, Klausuren, Punkte, Gleichungen |
| [regeln/oberflaeche.md](regeln/oberflaeche.md) | Telefon, Dialoge, Tasten, Ziehen, Wege, PC, Einstellungen, Hilfe |
| [DESIGN.md](DESIGN.md) | Farben, Schrift, Maße, Bausteine, Bewegung |
| [regeln/betrieb.md](regeln/betrieb.md) | Code, Prüfungen, Bau, Dienst-Arbeiter, Erinnerung, Windows-Starter |
| [regeln/frueher.md](regeln/frueher.md) | alter Wortlaut mit Anlass und Datum, nur zum Nachschlagen |

Eine Regel beschreibt, was sich dem Code nicht ansieht: was schiefging und warum
es so ist. Was der Code selbst sagt, gehört nicht hinein.

## Starten und Prüfen

```
npm install
npm run dev      # http://localhost:5180
npm run lint     # maßgeblich; ohne `--ext .js,.jsx` bliebe die Oberfläche ungeprüft
npm test         # 1340 Prüfungen, ohne Browser
npm run test:cloud                     # wolke.sql an einem echten Postgres
npm run test:oberflaeche               # baut und klickt alle Wege durch
node test-oberflaeche/lauf.mjs stapel punkte    # nur einzelne Bereiche, am fertigen Bau
                 # in der Cloud: BROWSER_PFAD=/opt/pw-browsers/chromium davor
node test-oberflaeche/fotos.mjs <ordner> /start "/einstellungen/aussehen"
                 # Bilder am Handymaß mit erfundenem Bestand (Optionen im Kopf der Datei)
node test-oberflaeche/tempo.mjs klein gross   # Start, Bewerten, Öffnen; auch mit 10.000 Karten
node test-oberflaeche/fluessig.mjs            # Wechsel je Seite, 4-fach gebremst: Bilder je Sekunde, Hänger
node test-oberflaeche/gesten.mjs              # Finger auf Leiste, Auswahl, Linien, Zuziehen: Bilder, Layouts, Abstand
node test-oberflaeche/vergleich.mjs <dist-alt> <dist-neu> [ordner]
                 # zwei Bauten Punkt für Punkt
node werkzeug/stapeldatei-pruefen.mjs <stapel.json|.csv>
node werkzeug/auswertung.mjs <sicherung.json> [--planer]
```

## Die zwei Wege, und warum sie getrennt bleiben

**Das ist die wichtigste Entscheidung der ganzen App.**

| | Übungen | Abrufen (der Lernweg) |
|---|---|---|
| Modi | Karteikarten, Lernen, Schreiben, Buchstabieren, Test, Zuordnen, Meteor, Schnellrunde, Fehlerheft | Abrufen, Startseite |
| Ablauf | je Modus | Frage → antworten → einschätzen (deckt auf) → bewerten |
| Reviews | `flag: "practice"` | `flag: "normal"` |
| Wirkung auf Termine | **keine** | FSRS rechnet neu |
| Zählt für die Strähne | ja | ja |
| Zählt für Einschätzung, Behaltenskurve, Plan | nein | ja |

Wiedererkennen (Zuordnen, Auswahlfragen) schadet nicht, es nützt nur weniger.
Schädlich wird es erst, wenn es die Messung verfälscht. Darum rühren die Übungen
den Lernstand nicht an.

## Regeln, die nicht verhandelbar sind

1. **Die Bewertung wird nie aus der Tippeingabe abgeleitet.** Exakte
   Übereinstimmung wird gemeldet, die Note wählt der Mensch.
2. **Der Kalibrierungsaufschlag wirkt auf das Ergebnis von FSRS, nie auf dessen
   Parameter**, sonst wäre die Historie für eine Nachoptimierung wertlos.
3. **`reviews` ist nur-anhängend** und wird nie destruktiv verändert.
4. **Jede Schemaänderung erhöht `VERSION` in `db.js`** und legt vorher eine
   Sicherung in `karteikasten-sicherung` ab.
5. **Kein offenes Chatfenster.** `ki.frage` verlangt den *Namen* einer Anweisung
   aus `prompts/`, nie einen Text.
6. **Kein Multiple Choice im Abrufweg.** In den Übungen ja, dort zählt es nicht.
7. **Keine Selbstauswahl der Wiederholungskarten.** Gewählt werden Fach und
   Umfang, nie einzelne Karten oder Themen. Keine Ausnahmen davon sind:
   „Kommt nicht dran“ (`nichtRelevant`), eine Aussage über den Stoff und nicht
   über das eigene Können; der Fragemodus, dessen Antworten Übung sind; die
   Rundengröße; „Nur bis zur Klausur“ (222). Drei Ausnahmen stehen unten.
8. **Keine Note durch die KI.** Hinweise zur Gliederung ja, Punkte nein.
9. **Die Strähne belohnt abgerufene Karten, nicht geöffnete Fenster.**
15. **Die Namen der Datenbanken sind Adressen, keine Titel.** `karteikasten` und
    `karteikasten-sicherung` bleiben; ein neuer Name hieße eine leere Datenbank.
40. **Geschrieben wird über `bestand.js`**, nie mit `db.put` aus der Oberfläche.
256. **Schalter gleiten, Antworten nicht.** Eine Auswahlleiste zeigt mit ihrer Markierung, was
    gilt. Sicher, Unsicher, Keine Ahnung und Nochmal, Schwer, Gut sind Antworten: nichts ist
    vorausgewählt, die Markierung erscheint erst unter dem aufgelegten Finger.
91. **Dieselbe Sache, dieselbe Zahl.** Was sagt, wie viel wartet, rechnet mit
    `heuteAnstehend`, nie mit einer eigenen Formel daneben, und schreibt es mit `dranText`
    („58 fällig, 74 neu“).
154. **Nie Daten ins Repo.** Das Projekt ist öffentlich. Vor jedem Commit mit neuen
    Dateien `git status` lesen; Schlüssel nie in `einstellungen`.

## Aufbau

`src/core` rechnet, ohne React und ohne Browserfenster, und ist vollständig
prüfbar. `src/ui` und `src/modes` zeichnen. Dazwischen steht je Bereich ein Hook
(`ui/abrufen/lauf.js`, `ui/ueben/durchgang.js`, `ui/faecher/stand.js` …).

```
src/core/
  bestand.js, store.jsx, db.js, migrationen.js   alle Daten und jede Änderung daran; Brücke zu React
  bestand/                                       die Befehle je Bereich: Ordnung, Karten, Antworten, Papierkorb …
  model.js, form.js, grenzen.js                  Datenmodell, Türsteher für Fremdes, Obergrenzen
  fsrs.js, lernstand.js, warteschlange.js        Termine; was drankommt; Tageslimits
  rundenbau.js, abruflauf.js, ablauf.js, runde.js, wiedervorlage.js   eine Runde Abrufen
  menuelage.js                                   wohin ein kleines Menü aufklappt
  seitenleiste.js                                welcher Eintrag der Seitenleiste gilt, „Zuletzt gelernt“, die Linie je Fach
  ankerzug.js                                    wie Anker und Wort auf „Abrufen“ der Maus nachgeben (291)
  startseite.js, stapelliste.js, stapelseite.js, faecherseite.js, punkteseite.js, rueckblick.js
                                                 die Rechnung hinter je einer Seite
  uebungsreihe.js, lernsitzung.js, mischen.js, haerte.js, meteor.js, testbau.js   Übungen
  neuekarten.js, einlesen.js, stapeldatei.js, dateitext.js, quizletdatei.js, importer.js   was hereinkommt
  abgleichlauf.js, abgleich.js, feldzeit.js, stellen.js, cloud.js, cloudkonto.js, konto.js   Abgleich und Konto
  sicherung.js, tagessicherung.js, notsicherung.js, unterlegen.js   Kopien und Überschriebenes
  aussehen.js, farben.js, schriften.js, lote.js, strichliste.js   Farben und Kontrast; Linien und Lerntage
  erststart.js, ankerfeld.js, abtauchen.js       der erste Start, die Hinweise, wann das Konto kommt; das Wasser am PC und am Telefon
  abitur.js, aehnlich.js, halbjahrwechsel.js     Tage bis zum Abitur; ähnliche und doppelte Stapel; Fächer ins nächste Halbjahr
  umzug.js, umzugspost.js                        der Umzug auf die neue Adresse, von Fenster zu Fenster (314)
  vorschlaege.js, neuedosis.js                   Vorschläge der Startseite; was ein Limit für neue Karten heißt
  ki.js, drift.js, generator.js                  der einzige Weg zu einem Sprachmodell
  scheduler.js                                   alter Fächerplan, nur noch für die Übungen
prompts/             die Anweisungen ans Sprachmodell, versioniert
src/ui/              Buehne.jsx hält die Hauptseiten im Speicher (245), uebergang.js und gleiten.js
                     bewegen, Leiste.jsx ist die Leiste unten, Seitenleiste.jsx mit seitenlage.js, leistenwahl.js und ankerzug.js die am PC (308), Pillen.jsx und leistenzug.js sind die Auswahlleisten,
                     Antworten.jsx die Antworten, zuziehen.js zieht Fach, Stapel und Blatt zu
src/ui/stil/         ein Stilblatt je Bereich, Farben nur in grund.css
src/modes/           Abrufen, Übungen, Fragen, Erklären (Feynman), Pretest, Prüfung, Thema, Aufgaben
test/                Prüfungen gegen den Kern und einen Testspeicher (fake-indexeddb)
test-cloud/          Konto B gegen Konto A, Grenzen und Rechte in wolke.sql
test-oberflaeche/    Klicktest, Fotos, Bildvergleich an der gebauten App
werkzeug/            Hilfsprogramme, erfundener Bestand (probe/), Starter für Windows
wolke.sql            Tabellen, Rechte und Funktionen der Cloud
```

## Datenmodell

| Ablage | Inhalt | Fassung |
|---|---|---|
| `folders`, `sets`, `cards` | Ordner, Stapel, Karten | 1 |
| `progress` | alter Lernstand der Übungen | 1 |
| `media`, `settings`, `sessions` | Bilder und Ton, Einstellungen, Sitzungen | 1 |
| `subjects` | Fächer: Behaltensziel, Klausuren, Tageslimit | 2 |
| `cardstates` | FSRS je Karte **und Richtung** (`<karte>:<richtung>`) | 2 |
| `reviews` | **jede einzelne Antwort**, die Historie | 2 |
| `drafts` | Kartenentwürfe ohne Rückseite | 3 |
| `kilog` | Protokoll der Modellaufrufe (bleibt lokal) | 3 |
| `explanations` | Erklärungen, versioniert | 4 |
| `exams` | Prüfungen mit Kriterienraster | 5 |
| `noten` | Punkte, ein Satz je Fach **und** Halbjahr | 6 |
| `lernzeit` | Zeitblöcke Lernen und Erstellen | 7 |
| `stellen` | Stelle je Stapel, offene Runden, zuletzt Geöffnetes | 8 |
| `ausgang` | was der Abgleich noch hochladen muss (nur im Gerät) | 8 |
| `ueberholt` | unterlegene Fassungen, 90 Tage (nur im Gerät) | 8 |

Jeder Datensatz trägt `updatedAt` und `feldzeit` und darf `deleted: true` tragen;
Gelöschtes bleibt als Grabstein. Felder ohne eigene Schemafassung haben einen
Normalfall, wenn sie fehlen: Karten `nichtRelevant`, `zweck`, `zweckKlausur`,
`wartet`, `masken`, `pflicht`, `abschnitt`; Fächer `prioritaet`, `klausuren`,
`reihenfolge`; `reviews` `fassung`, `ohneEingabe`, `erinnerungszeit`, `massnahmen`;
`cardstates` `eingefuehrt`, `lapsesFreigabe`, `spur`. `datenFassung` sagt, welche
Umstellungen aus `migrationen.js` gelaufen sind.

## Was ausdrücklich nicht gebaut wird

Kein offenes Chatfenster · kein „Lösung anzeigen“ im Tutor · kein Multiple Choice
im Abrufweg · kein „Alle KI-Karten übernehmen“ · kein Wiederlese- oder
Zusammenfassungsmodus · keine Notenvorhersage für Karten · keine Strähne für das
Öffnen · keine Selbstauswahl der Wiederholung · keine Erklärvideos.

**Vom Nutzer entschiedene Ausnahmen**, jeweils nach Rückfrage mit der Folge:

- 28.10.2026: Innerhalb eines Fachs lassen sich **Ordner** zum Abrufen wählen
  (`abrufStapel`, Weg `/abrufen/<fach>/ordner/<id,id>`). Der Rest bleibt fällig.
- 19.11.2026: Für eine Sitzung lassen sich **einzelne Stapel** wählen, und ein Stapel
  kann **ruhen** (`ruht: { seit, tage }`): Er fällt aus Plan und Zählungen, der
  Lernstand bleibt, eine Mitteilung erinnert daran. Einzelne Karten bleiben
  ausgeschlossen. Keine weitere Auswahl ohne erneute Rückfrage.
- 25.11.2026: **Ziele und Hochrechnung bei den Punkten**, ein grobes Gerüst und so
  beschriftet.
- 1.12.2026: Ein **ganzer Stapel** lässt sich abrufen (`baueStapelGanz`): Fälliges
  und Neues zählt normal, noch nicht Fälliges als Übung.

Nicht gebaut und nur nach Rückfrage: Prüfungsdeckel (127), Bibliothek,
Entwicklermodus, Rechtschreib-Modus, Konto-Einsicht für den Verwalter (Entwurf in
`notizen/Ideen`).

Erscheint etwas davon unterwegs sinnvoll, ist das das Zeichen, dass die
Spezifikation gerade erodiert: dann Rückfrage, kein Alleingang.

## Stapel aus Lernmaterial (im Chat)

Der Nutzer schickt ein Arbeitsblatt und nennt die Aufgaben, die er als Karten will.
Daraus wird eine **Stapeldatei** (Skill `anchor-stapel`, Format in
`src/core/stapeldatei.js`). **Er wählt die Aufgaben, nicht Claude**; fehlt ein
Aufgabentyp in seiner Auswahl, darauf hinweisen und nachfragen. Rechenwege als
`mehrschritt`, Formeln in `$…$`, Merkstoff als `cloze`, keine Nebeninformationen
(200). Dateien nach `Stapeldateien/` (nicht im Git), vorher mit
`werkzeug/stapeldatei-pruefen.mjs` prüfen (180). Wer das Format ändert, ändert den
Skill mit; `test/stapelpruefung.test.js` liest jedes Beispiel darin ein.

## Notizen (`notizen/`)

Was im Chat erarbeitet wird, liegt als Markdown unter `notizen/` (Analysen, Skripte,
Ideen, Aufgaben), damit es in den Vault übernommen werden kann. Keine persönlichen
Daten: Das Projekt ist öffentlich.

## Offen

- Prüfungszeiten und Pflichtlektüren sind leer und werden nicht geraten.
- Die Abiturnote wird nicht gerechnet (punkte.md).
- Lernstände nach dem Übernehmen eigener Planer-Parameter neu zu rechnen (139).
- Übungen rechnen mit dem alten Fächersystem (`progress`), der Plan mit FSRS. Das
  Nebeneinander ist gewollt, auf Dauer aber eine Quelle von Missverständnissen.

## Vorgehen

Kleine Commits, keine Umbauten außerhalb der laufenden Phase. Nach jeder Änderung
Lint und `npm test`, vor größeren der Klicktest. Neue Logik im Kern bekommt eine
Prüfung. Keine Abhängigkeit ohne Nennung und Begründung.

**Während des Umbaus (UMBAU.md, seit 22.12.2026) wird nur nach einem ausdrücklichen
Ja veröffentlicht.** Danach gilt wieder: Fertige, geprüfte Änderungen gehen ohne
Rückfrage direkt auf main (Wunsch vom 17.12.2026): erst `git fetch origin main` und
prüfen, dass nichts fehlt, dann auf main und den Arbeitszweig schieben und den Ablauf
„Veröffentlichen“ abwarten.
