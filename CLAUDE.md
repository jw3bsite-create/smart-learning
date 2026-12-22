# Anchor

*(Der Ordner und die Datenbanken heißen weiterhin `karteikasten` — siehe unten.)*

Arbeitssystem für die Abiturvorbereitung 2028 (Technisches Gymnasium
Baden-Württemberg). Läuft im Browser, Daten in IndexedDB, freiwilliger Abgleich
über Supabase, freiwilliges Sprachmodell über LM Studio oder einen Anbieter.

**Gestaltung:** Schrift, Rundung, Abstände, Schatten und Dauern nur in den
Stufen aus [DESIGN.md](DESIGN.md) (Regel 191), dazu die Rangordnung dort
(Regel 204). Neue Bauteile holen ihre Werte immer aus dem Erscheinungsbild,
nie als feste Zahl.

## Der Leitsatz

Die App ist kein Wissensspeicher und kein Erklärautomat. Sie zwingt zum
Abrufen und verteilt dieses Abrufen über Monate. **Alles, was das Abrufen
erleichtert, statt es zu erzwingen, ist ein Fehler — auch wenn es sich besser
anfühlt.**

Wer hier etwas ändert, prüft jede Änderung an diesem Satz.

## Sprache

Antworte auf Deutsch. Kommentare im Code auf Deutsch. Beschriftungen in der
Oberfläche auf Deutsch, in gehobenem, aber schlichtem Register — keine
Anglizismen, wo es ein deutsches Wort gibt. Bezeichner im Code folgen derselben
Sprache, soweit sie die Sache benennen (`karten`, `zustaende`, `abrufVerbuchen`).

## Starten

```
npm install
npm run dev      # http://localhost:5180
npm test         # 885 Prüfungen (Kern, Speicher, Abgleich, Dialoge, Push, Abschnitte)
npm run test:oberflaeche   # die gebaute App in Edge, am Handymaß (playwright-core)
                 # in der Cloud: BROWSER_PFAD=/opt/pw-browsers/chromium davor
node werkzeug/stapeldatei-pruefen.mjs <stapel.json|.csv>
                 # Stapeldatei prüfen wie die App, dazu Backslashes und KaTeX
node werkzeug/auswertung.mjs <sicherung.json> [--planer]
                 # Maßnahmen und Planer aus einer Sicherungsdatei, als Markdown
npm run lint
node test-oberflaeche/fotos.mjs <ordner> /start "/einstellungen@Erinnerung"
                 # Bildschirmfotos am Handymaß gegen den laufenden Server
                 # (in der Git-Bash mit MSYS_NO_PATHCONV=1 davor)
node test-oberflaeche/vergleich.mjs <dist-alt> <dist-neu> <ordner>
                 # Bildvergleich zweier Bauten, Punkt für Punkt
npm run symbole  # Symbole aus "Anchor Logo.pdf" (braucht: pip install pymupdf pillow)
```

Für den Alltag liegt eine Verknüpfung auf dem Schreibtisch; angelegt wird sie
mit `werkzeug\verknuepfung.ps1`. Sie ruft `werkzeug\starten.ps1` auf: prüft den
Port, startet bei Bedarf `werkzeug\server.cmd` kleingelegt und öffnet Edge
ohne Adresszeile.

Node liegt unter `C:\Program Files\nodejs` und ist weder in der Git-Bash noch in
PowerShell im Pfad. Vorher setzen:
`export PATH="/c/Program Files/nodejs:$PATH"` bzw.
`$env:Path = "C:\Program Files\nodejs;" + $env:Path`

## Die zwei Wege — und warum sie getrennt bleiben

**Das ist die wichtigste Entscheidung der ganzen App.**

| | Übungsmodi (Quizlet-Erbe) | Abrufen (der Lernweg) |
|---|---|---|
| Modi | Karteikarten, Lernen, Schreiben, Buchstabieren, Test, Zuordnen, Meteor | Abrufen |
| Ablauf | wie gehabt | Frage → tippen → Konfidenz (deckt auf) → bewerten (seit 1.12.2026, M2; abschaltbar) |
| Reviews | `flag: "practice"` | `flag: "normal"` |
| Wirkung auf Termine | **keine** | FSRS rechnet neu |
| Zählt für Strähne | ja | ja |
| Zählt für Kalibrierung, Behaltenskurve, Plan | nein | ja |

Wiedererkennen (Zuordnen, Auswahlfragen) schadet nicht — es nützt nur weniger.
Schädlich wird es erst, wenn es die Messung verfälscht. Darum bleiben die
Übungsmodi vollständig erhalten und rühren den Lernstand nicht an.

## Aufbau

```
src/core/     Rechnender Kern, ohne React, ohne Browserfenster, vollständig prüfbar
  db.js          IndexedDB, Schemafassungen, Sicherung vor jeder Migration
  model.js       Datenmodell: Karten, Fächer, Entwürfe, Erklärungen, Prüfungen
  fsrs.js        Hülle um ts-fsrs — hier und nur hier entstehen Termine
  scheduler.js   Der alte Fächerplan; versorgt noch die Übungsmodi
  warteschlange.js  Was drankommt, Tageslimits, Lastprognose
  kalibrierung.js   Konfidenz, Plausibilität, Behaltenskurve
  straehne.js    Strähne mit Pensum und Ruhetagen
  text.js        Normalisierung (die Bewertung leitet sich nie daraus ab)
  generator.js   Sieb für KI-Vorschläge
  ki.js          Der einzige Weg zu einem Sprachmodell
  drift.js       Erkennt, wenn ein Tutor seine Regeln verlässt
  noten.js       Punkte der Kursstufe: Halbjahre, Leistungen, Schnitte
  mischen.js     Der Fragemodus: Gewichtung nach Termin, Punkten, Dringlichkeit
  cloud.js       Abgleich mit Supabase (Verbindung, Anmeldung, Ablauf)
  abgleich.js    Die Regeln des Abgleichs als reine Rechnung
  abgleichtakt.js  Wann der Abgleich von sich aus läuft
  bestand.js     **Alle Daten und jede Änderung daran** — ohne React
  migrationen.js Nummerierte Umstellungen am Datenbestand, mit Kopie davor
  sicherung.js   Sicherungsdatei: Format, Prüfung, Zusammenführen
  notsicherung.js  Alles in eine Datei, wenn die App nicht mehr steht
  aktualisierung.js  Neue Fassungen melden statt still umschalten
  datei.js       Eine Datei zum Herunterladen anbieten
  beispiel.js    Beispielbestand: Maschinerie und durchgerechnete Historie
  beispiel-stoff.js  Der Stoff dazu (Kant, Hauptstädte) — reine Daten
  store.jsx      Nur noch die Brücke von `bestand.js` zu React
prompts/      Die Systemanweisungen als eigene Dateien, versioniert
src/modes/    Abrufen, Fragen, Feynman, Pretest, Tutor, Pruefung + die sieben
              Übungsmodi
src/ui/       Bildschirme und Bausteine
test/         885 Prüfungen (npm test), darunter der ganze Weg der Daten
              gegen einen Testspeicher (fake-indexeddb)
werkzeug/     Erzeugt die Symbole aus dem Logo (Python: pymupdf, pillow)
```

## Datenmodell

| Ablage | Inhalt | Fassung |
|---|---|---|
| `folders`, `sets`, `cards` | Ordner, Stapel, Karten | 1 |
| `progress` | alter Lernstand der Übungsmodi | 1 |
| `media`, `settings`, `sessions` | Bilder, Einstellungen, Sitzungen | 1 |
| `subjects` | Fächer: Ziel-Retention, Termin, Tageslimit | 2 |
| `cardstates` | FSRS je Karte **und Richtung** (`<karte>:<richtung>`) | 2 |
| `reviews` | **jede einzelne Antwort** — die Historie | 2 |
| `drafts` | Kartenentwürfe ohne Rückseite | 3 |
| `kilog` | Protokoll der Modellaufrufe (bleibt lokal) | 3 |
| `explanations` | Erklärungen, versioniert | 4 |
| `exams` | Prüfungssimulationen mit Kriterienraster | 5 |
| `noten` | Punkte der Kursstufe, ein Satz je Fach **und** Halbjahr | 6 |
| `lernzeit` | Zeitblöcke Lernen/Erstellen (`core/lernzeit.js`) | 7 |
| `stellen` | Stelle je Stapel, offene Runden, zuletzt Geöffnetes | 8 |
| `ausgang` | was der Abgleich noch hochladen muss (nur im Gerät) | 8 |
| `ueberholt` | unterlegene Fassungen, 90 Tage (nur im Gerät) | 8 |

Karten tragen `nichtRelevant`, Fächer `prioritaet` (1–3). Beides wirkt sich
aus, ohne dass eine Schemafassung nötig war: Fehlt das Feld, gilt der
Normalfall.

Jeder Datensatz trägt `updatedAt` und darf `deleted: true` tragen. Gelöschtes
bleibt als Grabstein, sonst käme es beim Abgleich zurück. Das gilt auch für
gelöschte Tonaufnahmen in `media`.

Weitere Felder, die ohne Schemafassung dazukamen: `reviews.fassung` (nach
welchen Regeln eine Antwort entstand), `reviews.ohneEingabe` (im Kopf statt
getippt), `cardstates.eingefuehrt` (wann zum ersten Mal gewertet — daraus
zählt das Tageslimit) und `cardstates.lapsesFreigabe` (Rückfälle beim letzten
Freigeben einer stillgelegten Karte).

Die Einstellung `datenFassung` sagt, welche Umstellungen aus
`core/migrationen.js` schon gelaufen sind.

## Regeln, die nicht verhandelbar sind

1. **Die Bewertung wird nie aus der Tippeingabe abgeleitet.** Exakte
   Übereinstimmung wird gemeldet, die Note wählt der Mensch. Keine
   Ähnlichkeitsschwelle, kein Levenshtein-Grenzwert im Bewertungsweg.
2. **Der Kalibrierungsaufschlag wirkt auf das Ergebnis von FSRS, nie auf dessen
   Parameter** — sonst wäre die Historie für eine spätere Nachoptimierung wertlos.
3. **`reviews` ist nur-anhängend** und wird nie destruktiv verändert.
4. **Jede Schemaänderung erhöht `VERSION` in `db.js`** und legt vorher eine
   Sicherung in `karteikasten-sicherung` ab.
15. **Die Namen der Datenbanken sind Adressen, keine Titel.** `karteikasten`
    und `karteikasten-sicherung` bleiben, obwohl die App umbenannt wurde: Ein
    Browser findet die abgelegten Daten allein unter diesem Namen wieder. Ein
    neuer Name hieße eine neue, leere Datenbank. Dasselbe gilt für das
    Browserprofil des Starters — dort wird darum umgezogen statt umbenannt.
5. **Kein offenes Chatfenster.** `ki.frage` verlangt den *Namen* einer Anweisung
   aus `prompts/`, nie einen Text. Wer eine neue Fähigkeit will, schreibt eine
   neue Anweisung — und muss sie dabei aufschreiben.
6. **Kein Multiple Choice im Abrufweg.** In den Übungsmodi ja, dort zählt es nicht.
7. **Keine Selbstauswahl der Wiederholungskarten.** Der Nutzer wählt Fach und
   Umfang, nie einzelne Karten oder Themen.

   Zwei Dinge sehen wie Ausnahmen aus und sind keine:

   **Abhaken** (`nichtRelevant`) nimmt eine Karte aus allem heraus. Das ist
   eine Aussage über den Stoff — der Lehrer sagt, das Kapitel wird nicht
   geprüft —, keine über das eigene Können. Darum heißt der Knopf „kommt nicht
   dran" und nicht „kann ich schon". Ob eine Karte sitzt, entscheidet weiter
   der Planer aus dem, was beim Abrufen geschieht; das Gefühl beim Ansehen der
   Vorderseite täuscht verlässlich und immer in dieselbe Richtung. Den Haken
   gibt es in der Stapelansicht und (seit 24. November 2026, auf Wunsch)
   direkt an der Frage im Abrufen, dort mit Rückfrage, die genau das sagt.

   **Der Fragemodus** (`mischen.js`, `modes/Fragen.jsx`) stellt auf Zuruf eine
   Runde zusammen. Er verschiebt keine Termine — seine Antworten tragen
   `practice`. Ohne diese Trennung wäre er die Hintertür, durch die man sich
   seine Wiederholungen selbst zusammenstellt.

   **Rundengröße und „weitermachen“** (seit 25. November 2026, auf Wunsch):
   Klein/Mittel/Groß/Frei ist Umfang, keine Auswahl. Ist alles Fällige
   durch, fragt das Abrufen nur, *ob* es weitergeht; *welche* Karten, nimmt
   `baueWeitere`: neue (über das Tageslimit, zählen normal) oder vorgezogene
   (nächstfällige zuerst, tragen `practice`, damit kein Abstand künstlich
   schrumpft).
8. **Keine Note durch die KI.** Strukturfeedback ja, Punkte nein.
9. **Die Strähne belohnt abgerufene Karten, nicht geöffnete Fenster.**

## Fallstricke

1. **Keine Hooks nach einem frühen `return`.** Alle Modi haben ihre
   Abbruchbedingungen bewusst nach allen Hooks.
2. **Keine Nebenwirkungen im Zustandsaktualisierer** — React ruft ihn im
   Prüflauf doppelt auf (siehe `Meteor.jsx`).
3. **Frische Länge beim Weiterschalten**, sonst endet eine Runde zu früh.
4. **Beim Tippen nicht in die Datenbank schreiben** (Bearbeiten, Prüfung).
5. **Texterkennung: die Lage der Wörter zerlegen, nicht den Text** — der
   Erkenner macht aus jedem Zwischenraum ein Leerzeichen.
6. **Vorlagen zerlegen ohne Verlust.** Ein Suchmuster, das auf eine Wortgrenze
   besteht, findet in einer Zeichenkette ohne Zwischenräume nichts und schluckt
   den Text (`hartTeilen` in `generator.js`).
7. **Ruhetage gelten erst, wenn danach wieder ein Lerntag kommt** — sonst
   verbraucht das Ende der Aufzeichnung sie. Und sie werden je Kalendermonat
   gezählt: Eine Lücke über den Monatswechsel bekäme sonst das doppelte
   Kontingent. Wie lang eine Unterbrechung sein darf, darf nicht vom Kalender
   abhängen.
8. **Karte und Abfragerichtung sind nicht dasselbe.** `cardstates` zählt je
   Richtung. Eine Zahl von dort neben „Karten" zu schreiben ergibt Sätze wie
   „30 Karten · 33 beherrscht".
9. **Fortschritt kommt aus `cardstates`, nicht aus `progress`.** Der alte
   Fächerplan lebt nur noch für die Übungsmodi. Wer ihn für eine Anzeige
   heranzieht, lässt dieselbe Karte an zwei Stellen zwei Wahrheiten haben.

### Beim Starter unter Windows

10. **Keine Ausgabe von Systembefehlen auswerten.** Der erste Starter suchte in
    `netstat` nach `LISTENING` — auf diesem deutschen Windows steht dort
    `ABHÖREN`. Ein Verbindungsversuch antwortet in jeder Sprache gleich.
11. **`.ps1` braucht eine Byte-Marke.** Windows PowerShell 5.1 liest eine Datei
    ohne BOM als ANSI; die Umlaute werden zu Kauderwelsch und die Datei ist
    syntaktisch kaputt.
12. **Keine deutschen Anführungszeichen in PowerShell-Zeichenketten.**
    PowerShell nimmt `„` und `“` selbst als Begrenzer und bricht mitten im Satz ab.
13. **`title` in einer Stapeldatei gehört vor jeden Klammerblock** — eine
    schließende Klammer im Titeltext beendet sonst den Block.
14. **Vite setzt den Fenstertitel der Konsole zurück.** Er wird darum von außen
    gesetzt, nachdem der Server antwortet (`Benenne` in `starten.ps1`).

### Bei Telefon und Tablet

16. **Eingabefelder nie unter 16 Punkten.** Safari auf dem iPhone zoomt sonst
    bei jedem Fokus die ganze Seite heran.
17. **`env(safe-area-inset-*)` gehört zu `viewport-fit=cover`.** Ohne den
    Ausgleich läuft der Inhalt im App-Betrieb unter Statusleiste und Balken.
18. **Keine Pfade ab der Wurzel.** `base: "./"`, relative Verweise im Kopf der
    Seite, `start_url` und `scope` relativ, der Dienst-Arbeiter aus
    `self.registration.scope` abgeleitet — sonst trägt der Bau nur, wenn er
    zufällig ganz oben liegt.
19. **Der Dienst-Arbeiter muss beim Einrichten einlagern, nicht nebenbei.**
    Die Bausteine werden geladen, ehe er die Aufsicht übernimmt. Die Liste
    setzt das Bauwerkzeug ein (`dienstArbeiter` in `vite.config.js`).
20. **Deutsche Anführungszeichen brechen Zeichenketten.** Das schließende ist
    ein anderes Zeichen als das öffnende; wer `„…"` schreibt, beendet die
    Zeichenkette mitten im Satz. Gilt in JavaScript wie in PowerShell — beides
    ist hier schon passiert. Im Zweifel ohne Anführungszeichen formulieren.
21. **`caches.match` braucht `ignoreVary: true`.** Setzt ein Anbieter
    `Vary: Origin`, findet der Browser nichts, obwohl alles im Speicher liegt —
    denn ein `crossorigin`-Skript schickt eine Origin-Kopfzeile mit, das
    Einlagern nicht. Der Fehler zeigt sich nur ohne Netz und nur bei den
    Anfragen des Browsers, nicht bei denen aus dem Programm.
22. **Verweise aus Supabase-Mails landen hinter dem `#`** — dort, wo auch die
    Seitenwege der App liegen, und die Bibliothek liest sie nur beim Aufbau der
    Verbindung. Die App baut sie aber erst bei Bedarf auf. Darum erkennt
    `main.jsx` eine Rückkehr vor dem ersten Zeichnen und stößt
    `rueckkehrVerarbeiten` an; vorher taten Bestätigungs- und Passwortverweise
    scheinbar nichts. Seitenwege beginnen immer mit `/`, eine Rückkehr nie.
23. **`signOut()` ohne `scope` meldet auf allen Geräten ab.** Supabase nimmt
    dann `global`. Abmelden heißt hier `local`; `global` nur ausdrücklich.
    Beim Passwortwechsel meldet Supabase von sich aus niemanden ab.
24. **Prüfen im Browserfenster: Ein Sprung auf dieselbe Seite mit anderem
    `#`-Teil lädt nicht neu.** Wer die Rückkehr prüfen will, braucht einen
    echten Seitenaufruf, etwa mit angehängtem `?probe=1`.
25. **Lernzeit zählt Handlungen, nicht offene Fenster.** Nur auf Lern- und
    Bearbeitungsseiten, nur sichtbar und mit Fokus, Pausen über
    `LEERLAUF` (eineinhalb Minuten) fallen heraus. Die Blöcke liegen nicht im React-Zustand (sonst zeichnet
    die App alle 30 s neu) und werden nur geschrieben, wenn sich ihr Ende
    geändert hat — sonst schöbe ein offenes Fenster den Abgleich endlos
    hinaus. Im Prüfbrowser ist `document.hasFocus()` falsch, es wird dort
    also nichts gemessen.
26. **Tonaufnahmen tragen ihre Zuordnung in der Kennung** (`ton_<karte>_<seite>`
    in der Ablage `media`). Der Abgleich holt nur die Datei, keine Felder
    daneben — stünde die Karte nur in einem Feld, wäre die Aufnahme auf dem
    zweiten Gerät verwaist und beim nächsten Aufräumen weg. Geprüft in
    `test/ton.test.js`. Aufgenommen wird erst bei offener Lösung, und die
    Datenrate ist begrenzt (Sprache, nicht Musik).
27. **Schriftschlüssel dürfen nicht verschwinden.** Die Namen in `SCHRIFTEN`
    (`core/gestaltung.js`) stehen in gespeicherten Einstellungen und in
    Sicherungen. Die alten (`serifen`, `humanistisch`, `schmal`, `buch`,
    `schreibmaschine`) bleiben darum als `alt: true` erhalten: wirksam, aber
    nicht mehr zur Wahl. Geprüft in `test/gestaltung.test.js`.
28. **In der Oberfläche heißt es „Cloud", im Code weiter `wolke`.** Der Nutzer
    hat den englischen Begriff verlangt; die Bezeichner (`core/cloud.js`,
    `wolkeStand`, `Wolkenteil`) bleiben, weil ein Umbenennen nichts sichtbar
    verbessert und überall anfassen müsste. Neue sichtbare Texte also „Cloud".
29. **Die Sicherung wird geprüft, ehe sie etwas ersetzt** (`core/sicherung.js`,
    `test/sicherung.test.js`). „Alles ersetzen" mit einer halben Datei löschte
    sonst den Bestand und legte nichts an dessen Stelle; davor schreibt die
    App zusätzlich ungefragt eine Datei mit dem jetzigen Stand.
30. **Beim Raten der Trennzeichen (Quizlet) darf die Leerzeile nur mitspielen,
    wenn es eine gibt.** Ohne Leerzeile ist der ganze Text ein Stück; das
    erste Trennzeichen darin ergibt genau ein Paar und keine übrige Zeile —
    nach Punkten die beste Lesart, in Wahrheit eine Karte mit der ganzen
    Vokabelliste als Rückseite. Ebenso muss bei Komma das vollwertige
    CSV-Lesen als eigene Lesart antreten, sonst zerschneidet der erste
    Beistrich ein Feld in Anführungszeichen. `test/quizlet.test.js`.
31. **Kalenderdateien (.ics) müssen gefaltet und maskiert werden.** Zeilen über
    75 Oktette und unmaskierte Kommas führen bei Apple und Google nicht zu
    einer Fehlermeldung, sondern zum stillen Verwerfen — man merkt es erst,
    wenn der Termin fehlt. `core/kalender.js`, `test/kalender.test.js`.
    Kennungen werden aus dem Fach gebildet, damit ein zweites Einlesen
    denselben Termin aktualisiert.
32. **Der Fehlerheft-Bereich im Fragemodus reicht Schlüssel herein**
    (`bereich.schluessel`, Format `<karte>:<richtung>`). Geübt wird daraus als
    Übung; die Termine im Abrufen bleiben beim Plan (Regel 7).
33. **Zeichen in ein Feld einsetzen, das React steuert, geht nur über ein
    input-Ereignis** (`ui/Zeichenleiste.jsx`). Wert setzen über den Setter des
    Prototyps, dann `input` auslösen; sonst überschreibt das nächste Zeichnen
    den Wert wieder. Und die Leiste muss `mousedown`/`pointerdown` abfangen,
    sonst verliert das Feld den Fokus und auf dem Telefon klappt die Tastatur
    bei jedem Zeichen zu.
34. **Formeln stehen zwischen `$…$` und werden nur angezeigt, nie verglichen.**
    Überall, wo Kartentext erscheint, läuft er durch `ui/Formel.jsx`
    (gewöhnlicher Text bleibt dabei unverändert). Verglichen und vorgelesen
    wird der Klartext aus `core/formel.js` (`rac{1}{2}` → „1/2", „1 durch 2").
    Hoch- und Tiefzahlen sind bewusst Unicode, kein Formelsatz: Sie lassen sich
    eintippen und überstehen jede Ausfuhr. Beim Schreiben von Python-Skripten
    mit `rac` aufpassen: `` wird sonst zum Seitenvorschub.
35. **Kartenzustände tragen `setId` und `subjectId` mit** — und Tageslimit,
    Pensum und die Balken der Fächer lesen genau diese Felder. Wechselt eine
    Karte den Stapel oder ein Stapel das Fach, müssen die Zustände nachziehen
    (`zustaendeNachziehen` in `core/store.jsx`). Vorher zählten umgehängte
    Stapel stillschweigend weiter fürs alte Fach.
36. **Eine Kopie ist eine neue Karte, eine verschobene bleibt dieselbe.**
    Kopieren und Duplizieren geben eine neue Kennung, also neuen Lernstand;
    Verschieben behält Kennung und Lernstand (`core/auswahl.js`). Tonaufnahmen
    hängen an der Kennung und müssen beim Kopieren mitkopiert werden.
37. **Der Formel-Editor (MathLive) lädt keine eigenen Schriften.** Er erkennt
    die KaTeX-Schriften, die `ui/Formel.jsx` über `katex.min.css` einbindet,
    und nutzt sie mit (`fontsDirectory = null`). Fällt diese Einbindung weg,
    steht der Editor ohne Schrift da. Seine Sonderbefehle (`\differentialD`,
    `\placeholder` …) übersetzt `editorZuKatex`; `test/formeleditor.test.js`
    setzt jeden Baustein und jedes Zeichen mit KaTeX.
38. **Zurück geht über den Verlauf** (`zurueck`, `zurueckZu`, `ersetze` in
    `App.jsx`). Einen festen Zielweg nur als Ersatz angeben, wenn es keinen
    Vorgänger gibt; sonst landet man bei „Alle Stapel" statt im Fach.
39. **Tastenkürzel nie auf Zeichen legen, die man beim Tippen braucht.**
    Die Leertaste deckte beim Abrufen auch mitten im Satz auf; mehrwortige
    Antworten waren unmöglich. Solche Kürzel mit `wenn` eingrenzen (etwa nur
    bei leerem Feld). `useTastatur` schweigt außerdem, solange ein Dialog
    (`.schleier`) den Fokus hat, sonst deckt Enter im Formel-Editor die Karte auf.

40. **Geschrieben wird über `bestand.js`, nie aus der Oberfläche heraus.**
    Eine Änderung wird im Arbeitsspeicher sichtbar **und** geschrieben; ein
    Fehler landet in `speicherfehler` und wird oben angezeigt. Wer in einer
    Komponente `db.put` aufruft, umgeht beides.
41. **Was zusammengehört, in einem Zug** (`db.schreibeMehrere`): Antwort und
    Termin, Karte und Lernstand, eine Seite geholter Daten. Ein Zug gelingt
    ganz oder gar nicht — und er wird ausdrücklich abgeschlossen (`commit`),
    sonst verwirft ihn ein Neuladen mitten im Tippen.
42. **Zwei Uhren beim Abgleich, und sie sind verschieden.** `updatedAt` ist
    die Änderungszeit auf dem Gerät und entscheidet, welcher Stand gewinnt.
    `geaendert` stempelt der Server beim Ankommen und entscheidet, was man
    schon geholt hat. Wer beides verwechselt, verliert offline Gelerntes.
43. **Änderungen an der Form von Einträgen gehören in `migrationen.js`**, mit
    neuer Nummer und Prüfung, nicht als Flicken beim Laden. Eine
    veröffentlichte Umstellung wird nie geändert, nur eine neue angehängt.
44. **Vokabelregeln gelten nicht für Rechnungen.** `normalisiere` wirft
    Klammern, Minuszeichen und Tippfehler weg — für „(sich) erinnern" richtig,
    für „x = −3" falsch. Für Rechnungen und Zahlen entscheidet
    `gleichwertig`/`istMathe` in `text.js`, streng.
45. **Ein leeres Antwortfeld ist kein Durchklicken.** Wer im Kopf antwortet
    und sich ehrlich bewertet, hat abgerufen; bei Rechenweg-Karten ist das
    Feld am Ende ohnehin leer. Unecht ist nur, was zu schnell kommt.
46. **Keine Browserfenster.** `window.confirm`, `prompt` und `alert` sehen auf
    dem iPhone fremd aus und fehlen in mancher installierten App ganz. Dafür
    gibt es `bestaetigen`, `erfragen` und `hinweisen` aus `ui/Rueckfragen.jsx`,
    jeweils mit `await`.
47. **Klickbare Flächen, die keine Knöpfe sein können** (Kachel mit Menü,
    Ordnerzeile mit Pfeil), bekommen `{...KLICKBAR}` aus `basis.jsx`. Sonst
    kommt man mit der Tastatur nicht hin. Alles andere ist ein `<button>`.
48. **Knöpfe in Formularen.** `Knopf` und `SymbolKnopf` sind von sich aus
    `type="button"`; absenden tut nur, wer `type="submit"` trägt. Vorher
    speicherte das Kreuz „Abbrechen" neben einem Namensfeld den Namen.
49. **Kopfzeilen:** Titel als `h1`, Knöpfe in `.kopf-werkzeuge`, das „···" in
    `.kopf-mehr`. Einzeln neben den Titel gestellt, brechen sie auf dem
    Telefon zu einer Treppe um.
50. **Dialoge übereinander:** Escape und Tabulator gelten nur dem obersten
    (`ui/dialogstapel.js`). Nicht selbst auf Escape hören.
51. **Ordner in Fächern sind gewöhnliche Ordner mit `subjectId`** (siehe
    `core/fachordner.js`). Kein zweites Ordnersystem anlegen. Sie stehen nur
    beim Fach, nicht im allgemeinen Ordnerbaum; ist das Fach weg, werden sie
    wieder gewöhnliche Ordner. Auflösen statt Löschen: Stapel rücken hinauf,
    nichts wandert in den Papierkorb außer dem Ordner. Abgerufen wird das ganze
    Fach — oder, auf Wunsch, ausgewählte Ordner (siehe Ausnahme unten).
52. **Push-Erinnerung ohne eigenen Server** (`core/pushplan.js`, `core/push.js`,
    `werkzeug/push-senden.mjs`, Auftrag `push-erinnerung.yml`). Die App schreibt
    nur Zahlen (fällige Karten je Tag) in `anchor_lage`; der Absender auf
    GitHub liest über `anchor_push_auftraege` mit einem Geheimnis, dessen
    Fingerabdruck in `anchor_push_zugang` liegt. Kein service_role. Die
    Protokolle des öffentlichen Projekts sind lesbar: dort nie Geräte,
    Adressen oder Kartenzahlen ausgeben. `web-push` ist Entwicklungs-
    abhängigkeit nur für den Absender, nicht im Bündel der App.
53. **Abschnitte sind keine Karten** (`core/abschnitte.js`). Sie stehen am
    Stapel (`abschnitte: [{ id, titel }]`), die Karte trägt `abschnitt`.
    Kein Lernmodus und keine Zählung muss sie kennen. Nach jeder Änderung
    an Abschnitten folgt `order` der Anzeige (`nachAnzeigeOrdnen`), damit
    Übungsmodi in derselben Reihenfolge abfragen.
54. **Ziehen an der ganzen Zeile** (`anfassen` in `ui/ziehen.js`): Maus nach
    ein paar Punkten Weg, Finger erst nach kurzem Halten. Felder und Knöpfe
    sind ausgenommen. Listen um Kartenzeilen brauchen
    `gridTemplateColumns: "minmax(0, 1fr)"`, sonst ragen sie am Telefon hinaus.
55. **Rückgängig und Nachlernen im Abrufen.** `abrufZuruecknehmen` löscht die
    Bewertung mit Vermerk und stellt den Zustand davor her (zehn Sekunden,
    Taste Z; stellt auch die Folge der Sitzung wieder her). Wiedervorlagen
    regelt seit dem 24. November 2026 `core/wiedervorlage.js` (siehe 70);
    sie kommen **ohne Selbsteinschätzung** — sonst verfälschte der zweite
    Versuch die Kalibrierung. Das Ergebnis der Sitzung zählt nur erste
    Versuche. Eine Wiedervorlage wegen Langsamkeit wird als Übung verbucht
    (FSRS hat die Karte schon als gewusst), ist sie dann falsch, als echter
    Fehler.
56. **Der Lerntag beginnt um 4 Uhr** (`util.js`: `tagesSchluessel`,
    `lerntagBeginn`). Für Lernzahlen immer diese; für echte Daten
    (Termine, Dateinamen) `kalenderSchluessel`. Wer Tage durchzählt, rechnet
    ab 4 Uhr oder mittags, nie ab Mitternacht.
57. **Seiten laden bei Bedarf** (`lazy` in `App.jsx`), KaTeX erst bei der
    ersten Formel (`Formel.jsx`). Was beim Start zu sehen ist, nicht lazy
    machen. Ein statischer Import aus einer eifrigen Datei hebt das Aufteilen
    auf (Rolldown warnt: INEFFECTIVE_DYNAMIC_IMPORT).
58. **Abstände nur in Stufen**: Klassen `oben-N`/`unten-N` mit N aus 0, 4, 8,
    12, 16, 24, 32 (`--a-1` … `--a-6`, mit der Dichte). Keine neuen Einzelwerte
    in `style` — seit dem 15.12.2026 für alle Größen, siehe Regel 191.
59. **Vor größeren Umbauten `npm run test:oberflaeche`.** Er klickt die
    Hauptwege durch und misst, ob am Handy etwas über den Rand ragt.
60. **Am PC ist die veröffentlichte Seite die App** (in Edge installiert).
    `localhost` aus „Anchor (alte Fassung)“ dient dem Umzug und dem
    Entwickeln (`core/umzug.js`, `ui/Umzug.jsx`). Daten liegen je Adresse
    getrennt im Browser; nur Abgleich oder Sicherungsdatei verbinden sie.
61. **Erinnerung am iPhone über „Kurzbefehle“** (`core/kurzbefehl.js`,
    `anchor_heute` in wolke.sql Fassung 6). Push über GitHub kommt nur alle
    paar Stunden (gemessen: etwa alle acht), taugt also nicht für Uhrzeiten.
    Die Adresse trägt einen eigenen Schlüssel (in der Wolke nur sein
    Fingerabdruck) und den öffentlichen Schlüssel als `apikey`; die Funktion
    hat darum einen unbenutzten Parameter `apikey`. Antwort nur Zahl und
    Satz, `text` ist null, wenn nichts fällig ist. Die Vorschau
    (`anchor_lage`) wird auch beim Verlassen der App sofort geschrieben.
62. **Der Quizlet-Knopf ist ein Lesezeichen** (`core/quizletknopf.js`). Die
    Funktion `quizletKnopf` läuft auf quizlet.com: nichts von außerhalb
    benutzen, altes JavaScript, und die Adresse endet auf `void 0` — sonst
    ersetzt der Browser die Seite durch den Rückgabewert. Quizlet sperrt
    automatische Browser aus; geprüft wird an nachgebauten Seiten. Ein
    eingefügter Quizlet-Link ist keine Karte (`nurQuizletLink`), vorher wurde
    er am Doppelpunkt zu „https“ geteilt.
63. **Am Telefon wird nicht gezoomt** (`touch-action: pan-x pan-y` am
    Wurzelelement bei groben Zeigern). Doppeltippen auf Text zoomte vorher
    heran, danach ließ sich die Seite seitlich schieben. Unten steht die
    `Fussleiste` (App.jsx); `.mitte` hält unten Platz dafür frei.
64. **Wischen nur in Übungsmodi** (`ui/wischen.js`, Karteikarten). Im
    Abrufen nie: Dort steht vor jeder Bewertung das Aufdecken. Die Karte ist
    je Karte neu aufgebaut (`key`), sonst dreht sie sich beim Weiterblättern
    sichtbar zurück und zeigt kurz die Antwort der nächsten.
    Seit dem 28.11.2026 (Nutzer: „holprig, funktioniert manchmal nicht“):
    Karteikarten und Vorschau teilen sich `useQuerzug` (`ui/wischen.js`,
    Rechnung in `core/wisch.js`, `test/wisch.test.js`).
    - **Beim Ziehen nie neu zeichnen**: Die Verschiebung geht direkt ans
      Element, nicht in den React-Zustand.
    - Der Zug hängt an dem, was **stehen bleibt** (`.karten-buehne`), nicht an
      der Karte, die fliegt und ausgetauscht wird.
    - `touch-action: pan-y` reicht am iPhone nicht: Ein nicht passiver
      `touchmove`-Horcher wehrt das Blättern ab, sobald der Zug eher
      waagrecht ist (auch schräg).
    - Nach dem Flug steht die Fläche **ohne Gleiten** wieder in der Mitte —
      sonst rutschte die nächste Karte von der Seite herein.
    - Weit **oder** schnell zählt; ein zweiter Wisch während des Flugs
      vollendet den ersten sofort. Auch auf Knöpfen (Vorlesen sitzt mitten auf
      der Karte) darf ein Wisch beginnen.
65. **Quizlet-Stapel aus einer Datei** (`core/quizletdatei.js`): PDF, Safari-
    Webarchiv, MHTML, HTML — erkannt am Inhalt, nicht an der Endung. Fremde
    Stapel lassen sich ohne Plus weder exportieren noch kopieren, die Seite
    sichern geht immer. PDF liest pdf.js (`pdfjs-dist`, Mozilla, die einzige
    Abhängigkeit dafür, der `legacy`-Bau für ältere iPhones); es lädt erst
    beim Einlesen und steht **nicht** im Vorrat des Dienst-Arbeiters
    (`vite.config.js`), sonst wüchse jede Aktualisierung um 1,8 MB. Aus den
    Textstücken werden Zeilen, daraus Paare: Tabelle (Rechner), Blöcke
    (Telefon), sonst abwechselnd. Beispieldateien in `test/daten`.
66. **`resolve.preserveSymlinks` bleibt an** (`vite.config.js`). OneDrive
    macht aus `node_modules` Platzhalter; Rolldown folgt ihnen beim Auflösen
    und findet dann kein Paket mehr — im Bau und im Entwicklungsserver, während
    Node alles findet. Zeigt sich erst Stunden nach `npm install`.
67. **„Lernen“ läuft nach Quizlet-Art** (`core/lernsitzung.js`, seit dem
    19. November 2026): Stufen neu → bekannt → gemeistert in einer Sitzung,
    Stand je Stapel im Gerät (`useMerker("lernen:<stapel>")`), Antworten als
    Übung. Der alte Rundenbau aus `scheduler.js` (`baueRunde`) wird dort nicht
    mehr gebraucht. „Beide Richtungen“ heißt in Lernen und Karteikarten
    „Zufällig je Karte“.
68. **Jede Funktion hat einen festen Farbton** (`Sinnbild` in `ui/basis.jsx`,
    Töne `--ton-*` in `stil.css`, im hellen Design dunkler): Abrufen blau,
    Fächer grün, Erklären und Lernen lila, Prüfungen und Test orange,
    Fehlerheft rot, Kalibrierung und Fortschritt türkis, Fragen gelb. Ein
    neues Sinnbild bekommt den Ton seiner Funktion, keinen neuen. Bewegungen
    rechnen mit `--wechsel` (0 bei „Ruhige Oberfläche“) und fallen bei
    `prefers-reduced-motion` aus. Kein Seiteneffekt per `transform` auf
    `.mitte`: sonst wird sie zum Bezugsrahmen fester Elemente.
69. **Tutoren sind ausgeblendet** (Wunsch des Nutzers, 19. November 2026): nur
    der Eintrag in der Seitenleiste fehlt, der Weg `/tutor` besteht weiter.
70. **Wiedervorlage nach Erinnerungszeit** (`core/wiedervorlage.js`, seit dem
    24. November 2026, Karteikarten und Abrufen): falsch → nach A Karten
    wieder (A = 90 s / Stapel-Median, 3–10), langsam richtig → einmal nach
    2·A, nach vier Fehlern Problemkarte. Alle Zahlen in `WERTE`. Gemessen wird
    vom Erscheinen bis zum Umdrehen, ohne Zeit im Hintergrund
    (`ui/stoppuhr.js`), gespeichert als `reviews.erinnerungszeit` — zusätzlich
    zu `antwortzeit`, die ihre Bedeutung für die Plausibilität behält.
    Mediane nur aus richtigen Antworten. Nur die Reihenfolge der Sitzung;
    Termine bleiben bei FSRS. Simulation: `werkzeug/wiedervorlage-simulation.mjs`.
71. **Zahlenfelder mit Komma nie als `type="number"`.** Am iPhone fehlt dort
    je nach Tastatur das Komma, und aus „0,5“ wird mal nichts, mal eine 5.
    Stattdessen Textfeld mit `inputMode="decimal"`, das seinen Text beim
    Tippen behält (`ZahlFeld` in `ui/Noten.jsx`, Lesen mit `zahlLesen`).
    Punkte: Leistungen haben Sorten (Klassenarbeit, Test …) mit Gewicht,
    Bezeichnungen zählen sich selbst durch (`leistungsName`), Leistungen ohne
    Punkte (`null`) zählen nicht mit.
72. **Einstellungen sind Unterseiten** (`#/einstellungen/<gruppe>`, seit
    25. November 2026): lernen, stimme, erinnerung, aussehen, cloud, daten,
    erweitert. Wer auf eine Einstellung verweist, verweist auf die Gruppe
    (Rückkehr aus der Cloud-Anmeldung: `/einstellungen/cloud`).
73. **Erklärtexte und Hilfe.** Bedienhinweise stehen nur in `core/hilfe.js`
    („Fragen zur App“, `#/hilfe/<frage>`), an der Stelle ein `HilfeLink`
    („?“). Übrige Erklärtexte tragen die Klasse `erklaerung`; „Minimal“
    (Einstellungen → Aussehen, `erklaerungen: false` + schlichte Sinnbilder)
    blendet sie aus. Warnungen und Rückfragen bekommen die Klasse nie.
    `test/hilfe.test.js` prüft, dass jedes „?“ auf eine vorhandene Frage zeigt.
74. **Vorlesestimme nach Güte** (`core/speech.js`): natürlich (Edge Natural,
    Apple Premium) vor erweitert vor einfach, dann Gegend (es-ES, de-DE), dann
    männlich (Wunsch des Nutzers). Eigene Wahl je Sprache in `localStorage`
    (`anchor:stimmen`), pro Gerät, nicht im Abgleich. Edges natürliche
    Stimmen brauchen Netz; scheitern sie, liest die beste lokale.
75. **„Oben im Stapel“** (`stapelOben`: abrufen | karteikarten; seit dem
    28.11.2026 steht in jedem Stapel mit Fach derselbe Lernsnack wie auf der
    Startseite — oben oder unter den Karteikarten, siehe 97): Die
    Karteikarten-Vorschau wie bei Quizlet (`ui/KartenVorschau.jsx`) verbucht
    nichts. Vom Nutzer zum Ausprobieren gewünscht; Vorgabe bleibt Abrufen.
    Mit „Abrufen“ steht oben gleich die erste Frage des Stapels mit der
    Einschätzung (`ui/AbrufEinstieg.jsx`); ein Tipp führt nach
    `/abrufen/<fach>/stapel/<id>/start/<karte:richtung>/<konfidenz>`, und das
    Abrufen setzt diese Karte vorn ein, die Einschätzung gesetzt, ohne
    Größenwahl. Der Aufbau dort ist wiederholbar (kein „schon erledigt“-Ref):
    React führt Effekte beim Entwickeln doppelt aus.
76. **Klausuren** (`core/klausuren.js`, seit 25. November 2026): mehrere je
    Fach (`subjects.klausuren`: name, datum, ordnerIds, stapelIds; nichts
    zugeordnet = ganzes Fach). `pruefungsdatum` wird im Datenspeicher
    (`store.jsx`, `mitKlausurTermin`) aus der nächsten kommenden Klausur
    abgeleitet — wer Fächer liest, bekommt es fertig; wer schreibt, schreibt
    `klausuren`. Ein Fach ohne Liste behält seinen alten Termin (erscheint als
    Klausur „Prüfung“, Kennung `termin`, bekommt beim ersten Speichern eine
    echte). Endspurt nimmt nur die Stapel der nächsten Klausur.
    Stapel sortieren: `SORTIERUNGEN`/`stapelSortieren`, gemerkt als
    `stapelSortierung`.
77. **Klausurnähe gewichtet das Abrufen** (seit 26.11.2026, Wunsch des
    Nutzers): `baueSitzung({ gewicht })` zieht unter den Fälligen gewichtet
    zufällig (`gewichtetZiehen`) und ordnet gewichtet (`gewichtetReihen`);
    Gewicht aus `gewichtNachKlausur` (Klausur bis 30 Tage vorher bis ×5, dazu
    bis ×2 für Überfälliges). Keine Selbstauswahl: Fällig bleibt fällig.
    `/abrufen/alle[/start/<karte:richtung>/<k>]` ruft alle Fächer ab (von der
    Startseite, dort die erste Frage per `AbrufEinstieg startseite`).
78. **Verschenkte Punkte** (`halbjahrVerschenkt`, `abiStand().verschenkt`):
    Σ (15 − Fachpunkte) / alle Fächer des Halbjahres, fürs Abi × 10. Rot am
    rechten Balkenende; erreicht + verschenkt + Hochrechnung ≤ 900. Startseite:
    nur Zahlen und Balken, Sätze erst nach Tipp; kleine Balken ohne Ziel-Strich.
79. **Probe-Modus bei den Punkten** (`ui/Probe.jsx`): Probenoten nur in
    localStorage (`kk:punkteProbe`), über `useNotenfaecher()` in Punkte-Seite
    und Ziel-Bausteinen eingemischt, nie in `notenfaecher` geschrieben.
80. **Antippen abbrechen** (`main.jsx`): Zieht man den Finger von einer
    Kachel/einem Knopf weg, schluckt ein Klick-Abfang den Klick. Zurück-Pfeil
    endet an der Startseite.
81. **Navigation** (26.11.2026): Jede Unterseite und jeder Vollbild-Modus
    beginnt links mit `ZurueckKnopf` (basis.jsx, rund, nur Pfeil). In den
    Modi bleibt am Handy die Logo-Leiste (`ui/MenueStreifen.jsx`, darin auch
    `VerlaufKnoepfe`) — `ModusRahmen` klebt Leiste und Kopf gemeinsam
    (`.modus-oben`). Top-Reiter (Start, Fächer, Stapel) haben keinen.
82. **Navigierleiste** (= untere Leiste; Erstellen-Blatt seit 3.12.2026 siehe 141): gleitender Zeiger `.fuss-zeiger`,
    Größe `navGroesse` (→ `--nav-skala` am Wurzelelement), `erstellen`:
    "plus" (runder Knopf, `PLUS_WEGE`) | "vereint" (Reiter Erstellen,
    Stapel als Leiste auf der Fächer-Seite). Erstellen-Blatt: `ui/Erstellen.jsx`.
83. **Startseite-Einstieg** (`AbrufEinstieg startseite`, Stand 27.11.2026),
    seit dem Abend der **Lernsnack** — ein vollwertiger kleiner Abruf in der
    Kachel: Einschätzung → Antwort tippen → aufdecken → bewerten, ohne
    Sprung, ganz normal verbucht (`abrufVerbuchen`, flag `normal`). Nur
    ansehen gäbe es nicht: Das wäre Erleichtern statt Erzwingen. Umfang
    wählbar (`snackGroesse`: 5/10/20/ohne Ende) — Umfang, keine Auswahl.
    Beide Kästen haben feste Maße: Das „Blatt“ trägt Frage und Lösung
    übereinander (die verdeckte Seite hält die Höhe), die Handlungszeile ist
    56 px hoch, was auch darin steht. Die getippte Antwort steht in der
    Kopfzeile, nicht im Blatt — dort ließe sie es beim Tippen wachsen.
    **Der Stand einer Karte ist ein Ganzes** (`stand`: Phase, Einschätzung,
    Eingabe, Uhren) und gilt nur für die Karte, deren Schlüssel er trägt —
    abgeleitet, nicht nachgestellt. Er übersteht den Seitenwechsel (in `wahl`
    neben der Komponente) und geht beim Tipp auf die Kachel ins große Abrufen
    mit (`uebergeben`/`uebernehmen` in `ui/uebergang.js`, zwei Minuten
    gültig, nur für `/abrufen/alle`). Vorher begann die Karte dort von vorn
    und die getippte Antwort war weg (vom Nutzer gemeldet). Das Abrufen
    übernimmt den Stand in einem Effekt **hinter** seinen beiden Uhr-Effekten,
    damit er sie im selben Zug überschreibt; wiederholbar je Sitzung.
    **Bewertungsknöpfe** (`bewertungKnoepfe`, Vorgabe „uebereinander“):
    übereinander folgt dem Daumen. Im Snack wird die Handlungszeile dann
    212 px hoch, und alle drei Zustände füllen sie (drei Einschätzungen
    untereinander, großes Feld mit „Aufdecken“, vier Bewertungen) — sonst
    spränge die Höhe wieder.
    Was davor galt:
    Einschätzung → kleines Antwortfeld; ein Tipp **irgendwo auf die Kachel**
    (außer auf Knöpfe, Feld und die Einschätzungsfrage) führt nach
    `/abrufen/alle/start/<karte:richtung>[/<k>]` — normales, verbuchtes
    Abrufen. `startseiteModus: "karteikarten"` zeigt stattdessen
    `KartenVorschau` (anstehende Karten, `reihenfolgeBehalten`).
    Die Frage wechselt dort nicht bei jedem Blick: Die Wahl gilt eine halbe
    Minute (`WAHL_GILT`, neben der Komponente, überlebt den Seitenwechsel) —
    wer zwischen Start und Stapel hin und her geht, findet dieselbe Frage.
    Im Abrufen wird die mitgegebene Karte **aus ihrem Schlüssel gebaut**
    (`aufgabeAusSchluessel`), nicht in der Sitzung gesucht: Neue Karten zieht
    `baueSitzung` zufällig und nur bis zum Tageslimit, die gesuchte fehlte
    also oft — dann kam eine andere Frage und die Einschätzung war verloren
    (`test/startkarte.test.js`).
    Der Übergang liegt in `ui/uebergang.js` (`wachsend`) und gehört dem
    Browser: `startViewTransition`, und beide Seiten tragen denselben
    `view-transition-name: abruf-karte` (die Kachel der Startseite, der
    Frageblock im Abrufen — darum dort die eigene Klasse `abruf-frage`, denn
    `.frage-block` steht in mehreren Modi, zum Teil zweimal auf einer Seite,
    und ein Name darf nie doppelt vorkommen). Das Versprechen der Rückruf-
    funktion wird erst eingelöst, wenn die neue Seite steht: `App.jsx` meldet
    das über `wegGesetzt()` aus einem Effekt (nach dem Einbauen, vor dem
    Zeichnen), Notbremse nach 500 ms. Sonst fotografiert der Browser den
    alten Zustand zweimal — und jede Wartezeit steht dem Nutzer als
    stehendes Bild vor Augen. Darum auch `.im-uebergang` am Wurzelelement:
    Die neue Seite blendet währenddessen nicht noch einmal ein (`.mitte`),
    zwei Blenden übereinander sahen fahl aus. Die Logo-Leiste trägt
    `view-transition-name: kopfleiste` und bleibt dadurch stehen. Zwei Anläufe davor scheiterten: die Kachel selbst
    in Lage und Maßen zu bewegen ließ den Browser jedes Bild neu setzen und
    hakte; eine Kopie mit aufgehendem `clip-path` lief flüssig, ließ aber
    dazwischen einen dunklen, leeren Augenblick. Kann der Browser keine
    View Transitions oder ist `--wechsel` 0 („Ruhige Oberfläche“), geht es
    ohne Bewegung weiter; `.mitte` blendet ohnehin weich ein.
84. **Ausstehende Leistungen** (`notenfach.ausstehend = { anzahl, sorte }`,
    `fachBestfall`, `ausstehendVon`): verschenkt = 15 − Bestfall. Im
    Ziel-Balken liegen die Schichten übereinander, jede für sich ganz rund
    (Wunsch des Nutzers, 27.11.2026): zuunterst blass die Hochrechnung,
    darüber Rot bis „erreicht + verschenkt“, obenauf der erreichte Balken.
    So schaut Rot rechts unter dem erreichten hervor, ohne eigene Rundung am
    Anfang. Sehr kleine Werte bleiben mindestens so breit wie hoch.
85. **Grundfarbe** (`grundton` in der Gestaltung): setzt `--grund*`/`--rand`
    und hell/dunkel nach Helligkeit; null = wie das Design.
    Sie überdeckt `design` — darum nimmt jede Design- oder
    Erscheinungsbild-Wahl sie weg (`werteZumAnlegen`, 28.11.2026; vorher
    ließ sich hell/dunkel/tief nicht mehr wählen). Die Wahl heißt in der
    Oberfläche „Hell oder dunkel“, nicht mehr „Grundton“.
86. **Am Handy ist jede Seite ≥ 100dvh + 1px** (`.buehne`): Auf kurzen Seiten
    stand die Navigierleiste in der iPhone-App sonst zu hoch.

87. **Der Balken oben in den Modi** (`core/fortschritt.js`, 27.11.2026):
    Er misst nicht die Stelle in der Runde, sondern was sitzt — richtig ein
    ganzer Punkt, ein Fehlversuch ein halber. Je Karte zählt nur ihr bester
    Stand (`Math.max`), sonst schöbe dieselbe dreimal falsch beantwortete
    Karte den Balken dreimal. Abrufen rechnet aus `ergebnisse`, Karteikarten
    aus „Weiß ich / Noch üben“; Nenner sind die **verschiedenen** Karten der
    Runde, Wiedervorlagen sind dieselbe Karte. `test/fortschritt.test.js`.
88. **Stapel ohne Fach** (Fächerseite): Die Zeile öffnet den Stapel, das
    Auswahlfeld ordnet ihn einem Fach zu, der Papierkorb wirft ihn weg —
    beide halten den Klick auf (`stopPropagation`), sonst öffnete sich der
    Stapel.
89. **Abbruch ist kein Tippen** (`ui/KartenVorschau.jsx`): Scrollt der
    Browser, weil der Finger auf dem Karussell aufsetzte, kommt
    `pointercancel`. Lief das durch denselben Weg wie das Loslassen, drehte
    sich die Karte beim Scrollen um. Gedreht wird nur ohne nennenswerte
    Bewegung (`seitlich === null`), ein Abbruch tut nichts.
90. **Wer einen Durchgang neu beginnt, setzt auch seine Zählungen zurück.**
    In den Karteikarten begann der Balken nach „Nochmal“ und nach dem
    Mischen mit den Urteilen der vorigen Runde. Der Lernsnack merkt sich
    Zähler und Bewertetes neben der Komponente (`snack`, eine halbe Stunde),
    sonst stand er nach jedem Seitenwechsel wieder bei 0.
91. **Dieselbe Sache, dieselbe Zahl** (27.11.2026, nach einer Durchsicht
    aller Zahlen). Was sagt, wie viel wartet — Reiter „Abrufen“,
    Seitenleiste, „offen“ auf der Startseite, „Alles abrufen“, Fachkacheln,
    Fachseite, die Runde im Abrufen —, rechnet mit `heuteAnstehend`
    (`core/warteschlange.js`), und das ist die Sitzung selbst: alles Fällige
    plus neue Karten bis zum Tageslimit. Nie eine eigene Formel daneben
    (vorher: 101 „offen“, „Alles abrufen (47)“ mit einer festen 20, und die
    Runde brachte eine dritte Zahl). Dazu:
    - **Tageslimit je Fach**, auch ohne Fachwahl. Früher galt dann die
      Summe der Limits, ein Fach bekam den ungenutzten Rest der anderen, und
      die Fachkacheln ergaben zusammen nicht die Gesamtzahl.
    - **Stapel ohne Fach** kommen nirgends vor, auch nicht über die
      Startseite oder „alle Fächer“ (`baueSitzung`, `baueWeitere`,
      `fachZaehlung`).
    - **„neu“ heißt: kommt heute.** Je Stapel gibt es kein Limit; dort heißt
      die Zahl darum „ungesehen“ (sonst wäre die Summe der Stapel größer als
      „neu“ im Kopf des Fachs). Die Tageslage zeigt „Neu heute … von N
      ungesehenen“; fällig + neu heute = „Alles abrufen“.
    - **„hängt“ zählt Karten**, nicht Richtungen (`gesperrtKarten`) — wie
      das Fehlerheft.
    - **Fehlerheft**: Die Zahl in der Seitenleiste ist die der Seite
      (gewählter Zeitraum, nur vorhandene Karten, `nurVorhandene`); dort
      heißt sie „Abfragen“, weil jede Richtung eine Zeile ist. `useMerker`
      hält mehrere Stellen mit demselben Schlüssel gleich.
    `test/zahlen.test.js`.
92. **Bedienhilfen** (`ui/bedienung.js`, nach dem UX-Bericht vom
    27.11.2026, Sicherung davor: Tag `sicherung-2026-11-27-vor-ux-umbau`):
    - `useTippSchutz(zustand)`: Nach jedem Zustandswechsel zählen Tipps auf
      die neuen Knöpfe kurz nicht (`tippSchutz`: aus/kurz/normal/lang, 0 bis
      500 ms); ein ignorierter Tipp wackelt. Der Schlüssel muss die Karte
      enthalten, sonst begann die Sperre beim Öffnen der Seite und der
      erste Tipp einer Runde galt sofort. Nur für Klicks, nicht für Tasten.
    - `useUntereinander()`: `bewertungKnoepfe` „automatisch“ (Vorgabe) =
      am Handy übereinander, am PC (breit und feiner Zeiger) nebeneinander.
      Einschätzung und Bewertung folgen derselben Anordnung.
    - `ANTWORTFELD`: Antwortfelder ohne Autokorrektur und Vorschläge — die
      iPhone-Tastatur lieferte sonst die Antwort mit.
    - `NOTEN_SINN`: Was die Bewertungen heißen; „Schwer“ nach „Keine Ahnung“
      und leerem Feld fragt einmal je Gerät nach (`erstesMal`).
    - +-Knopf: Seiten mit ihm haben unten Platz für ihn (`.mit-plus`), beim
      Scrollen nach unten tritt er beiseite.
93. **Die Runde lebt nicht auf dem Bildschirm** (`core/runde.js`,
    `ui/runde.js`, `ui/RundenLeiste.jsx`, 27.11.2026). Das Abrufen schreibt
    nach jeder Handlung einen Schnappschuss (nur Schlüssel und Zustände,
    keine Karten) nach `kk:abrufRunde`; beim Öffnen desselben Orts
    (`rundenBasis`: Fach, alle, Auswahl) am selben Lerntag geht es dort
    weiter, sonst wie immer. Ein Einstieg mit Startkarte beginnt neu. Fehlt
    beim Wiederherstellen eine Karte, beginnt lieber eine neue Runde als
    eine halbe. Fertig → Schnappschuss weg. Das Speichern steht **hinter**
    den Uhr-Effekten, damit die Erinnerungszeit mitgeht; jede neue Sitzung
    (`neuBeginnen`, Endspurt, Neubau) bekommt eine neue `rundenId`.
    Solange eine Runde offen ist, steht über der Navigierleiste „Abrufen ·
    7 von 20 · Fortsetzen“ (`.mit-runde` schafft Platz); das Kreuz beendet
    sie mit Rückfrage. `test/runde.test.js`.
    Ebenso gemerkt: Karteikarten je Stapel (`kk:karteikarten:<id>`, neu bei
    anderer Kartenauswahl, vergessen am Ende) und der Lernsnack
    (`kk:snack`: Bewertetes je Lerntag, Zähler 30 Minuten).
94. **Nachprüfung „sicher, aber falsch“** (`sicherAberFalschGestern` in
    `core/fehler.js`, 27.11.2026): Was am vorigen Lerntag mit „Sicher“
    eingeschätzt und „Nochmal“ bewertet wurde, steht am Folgetag auf der
    Startseite und läuft als Fragenrunde (`/fragen/nachpruefung`) — Übung,
    keine Terminwirkung. Erledigt ist eine Karte, sobald sie heute einmal
    geübt wurde, egal wie (die Fragenrunde wertet nach genauer
    Übereinstimmung; lange Antworten träfen nie). Nach „sicher, aber
    falsch“ bietet die Rückgängig-Leiste „Warum lag ich falsch?“ an: legt
    eine Erklärung mit der Frage als Thema an (`erklaerungAnlegen`).
    **Hinweise beim ersten Mal** (`erstesMal`, je Gerät): erstes „Nochmal“,
    erstes „sicher, aber falsch“, erste Stilllegung — in der
    Rückgängig-Leiste, die dann 16 statt 10 Sekunden steht.
95. **Feste Knopfzone im Abrufen** (27.11.2026): Einschätzung, Aufdecken
    und Bewertung stehen in `.knopf-zone` (fest am unteren Rand) auf vier
    festen Plätzen (`platz-1` … `platz-4`; übereinander Zeilen,
    nebeneinander Spalten). Aufdecken auf Platz 3 = dort, wo danach „Gut“
    erscheint; Einschätzung übereinander auf 2–4, nebeneinander auf 1–3.
    Seit dem 28.11.2026 (Durchsicht am Bild, Nutzer: „holprig, zu viel
    Scrollen, Dinge überdecken sich“): Übereinander baut sich die Zone von
    unten auf und zeigt **nur benutzte Zeilen**; Platz 4 bleibt unten, also
    bleibt „Aufdecken“ = „Gut“. Der Platzhalter (`.knopf-zone-platz`) wird
    **gemessen** (ResizeObserver), nie geschätzt — fest bemessen verschwand
    Inhalt darunter oder man scrollte ins Leere. Die Rückgängig-Leiste steht
    **in** der Zone (`.knopf-zone-rueck`), nicht darüber schwebend; „Zeichen“
    und „Eingeschätzt als …“ bilden die unterste Zeile (`.zone-info`). Ist am
    Handy die Tastatur offen (visualViewport), tritt die Zone beiseite —
    aufgedeckt wird dann mit Enter. Nach dem Aufdecken rollt die Seite die
    Lösung (`.rueckmeldung`) über die Zone, höchstens bis unter den Kopf.
    Oberflächentest sucht `.knopf-zone-raster .antwort:not(.note)` bzw.
    `.knopf-zone .note`.
96. **Bewertungen dieser Runde** (Knopf „···“ im Kopf des Abrufens,
    28.11.2026): Jede Bewertung der laufenden Runde lässt sich bis zum
    Rundenende ändern — zurücknehmen (`abrufZuruecknehmen`, Lernstand von
    davor) und mit der neuen Note zum ursprünglichen Zeitpunkt neu
    verbuchen. Gesperrt, sobald dieselbe Karte danach noch einmal bewertet
    wurde: deren Rechnung baute auf der alten Antwort auf. Die Reihenfolge
    der Runde (Wiedervorlagen) bleibt unverändert. Dafür trägt jedes
    Ergebnis `verbucht`, Antwort- und Erinnerungszeit, Flag und Modus mit —
    auch im gespeicherten Schnappschuss, also auch nach dem Neuladen.
    Im Fenster „Karte bearbeiten“ gibt es „Löschen“; `aufGeloescht` wird
    *vor* dem Löschen gerufen, damit die Karteikarten die fehlende Karte als
    gelöscht erkennen und an derselben Stelle weitermachen.

97. **Der Lernsnack auch im Stapel** (28.11.2026): `AbrufEinstieg` ist für
    Startseite und Stapel dieselbe Kachel (`Lernsnack`), im Stapel nur mit
    dessen Karten und `key={setId}`. Zähler und Karte je Bereich, Bewertetes
    für alle gemeinsam (`core/snack.js`, `test/snack.test.js`). Der Tipp auf
    die Kachel nimmt Stand **und Menge** ins große Abrufen mit
    (`uebergeben({ …, groesse })`); die gemerkte Rundengröße bleibt.
    „Heute dran“ in der Stapelübersicht führt ins Abrufen und zählt mit
    `heuteAnstehend` (vorher: ins Üben, samt Stapeln ohne Fach).
98. **Ziel-Balken, Rot** (28.11.2026, nach zwei Anläufen): Rot liegt unter
    dem Erreichten, beginnt kurz vor dessen Ende und läuft ohne Spalt aus der
    Rundung heraus, mit derselben Rundung am eigenen Ende (mindestens zwei
    Drittel der Höhe weit, sonst sähe man das Ende nicht). Es beginnt **nicht**
    bei 0: Unter der linken Rundung schimmerte es sonst am Rand durch. Abi- und
    Halbjahresbalken sind gleich dick (Start 8, Punkte-Seite 12).
99. **Gelöschtes öffnen** (`/papierkorb/<ordner|stapel>/<id>`, 28.11.2026):
    Ordner zeigen ihre Stapel, Stapel ihre Ansicht ohne Bearbeiten, Karten
    Vorder- und Rückseite. Lernen, Abrufen oder eine Einschätzung fragt einmal
    „Zurückholen?“; „Nein, trotzdem weiter“ startet einen **Probelauf**
    (`/papierkorb/stapel/<id>/<modus>`, `ui/KorbLauf.jsx`): ein zweiter Bestand
    im Arbeitsspeicher (`ProbeSpeicher` in store.jsx, `erzeugeBestand({ db:
    stummeDb, anfang })`, `core/papierkorb.js`) — es wird gerechnet, nichts
    gespeichert, nicht abgeglichen. Dazu: `probe` aus `useDaten()`, keine
    Runde/Karteikarten-Stelle im Gerät, `useMerker` mit `:<stapel>` am Ende
    bleibt im Kopf, Stift, Stern, Haken und Tonaufnahme fehlen (`NurAnsehen`
    in `ui/korbprobe.js`), `gehe()` leitet Wege zum Probestapel in den
    Papierkorb um. „Nein“ gilt, solange man beim Stapel bleibt.
    `test/papierkorb.test.js`.
100. **Start unter der Rundengröße** (Abrufen): ein Tipp startet mit der
    zuletzt gewählten Größe, Enter ebenso (Wunsch des Nutzers, 28.11.2026).
    Seit dem 15.12.2026 gibt es die Wahl vor der Runde nicht mehr (Regel 190).

101. **Logo oben links** (`ui/Logo.jsx`, Gestaltung `logoHintergrund`):
    mit grünem Grund (`logo-96.png`) oder nur der Buchstabe
    (`logo-buchstabe.png`, als Maske in `--schrift`). Beides schreibt
    `werkzeug/symbole.py`. Startbild und App-Symbol bleiben grün.

102. **Mitwachsende Felder** (`ui/WachsFeld.jsx`, 29.11.2026): Karten-Editor,
    „Karte bearbeiten“, Entwürfe und Einfuhr-Durchsicht. Edge nutzt
    `field-sizing: content`, ältere iPhones messen gesammelt (erst alle
    lesen, dann schreiben). Neue Kartenfelder darüber, nicht als `textarea`.

103. **Karte mitten hinein** (Editor, 29.11.2026): „+“ auf der Kante über
    jeder Zeile, Strg+↵ legt darunter an. `karteEinfuegen` gibt nur der neuen
    Karte eine Zahl zwischen den Nachbarn (`einfuegeStelle`); neu gezählt
    wird erst, wenn kein Platz mehr ist — sonst überschrieben die neuen
    Zeitstempel beim Abgleich Änderungen eines anderen Geräts. `order` ist
    darum nicht immer ganzzahlig.

104. **Lernen: nächste Runde** (`rundeBauen` in `core/lernsitzung.js`,
    1.12.2026): Bis zu einem Drittel aus früher begonnenen Karten, dann neue,
    dann übrige begonnene; die Karten der letzten Runde (`zuletzt`) kommen
    zuletzt. Vorher wiederholte „Nächste Runde“ dieselbe Runde.
105. **„Zuletzt gelernt“ zählt Geöffnetes** (`ui/zuletzt.js`,
    `kk:zuletztStapel`): Stapelansicht, Übungsmodi, Abrufen nur bei genau
    einem gewählten Stapel. Antworten aus `NICHT_GEOEFFNET` (abrufen,
    endspurt, fragen, pretest) zählen nicht — sonst stand dort, was im
    Abrufen eines Fachs zufällig dran war.
106. **Bearbeiten springt zur Karte** (`/stapel/<id>/bearbeiten/<karte>`):
    Stift in Stapelansicht und Fehlerheft. Die Zeile wird gerollt, fokussiert
    und kurz umrandet (`.angesprungen`).
107. **Navigierleiste fest auf 115 %** (`NAV_SKALA` in `App.jsx`). Pfeile,
    Leistengröße und die Erstellen-Wahl gibt es nicht mehr; der +-Knopf ist
    der einzige Erstellen-Weg.
108. **Rundengröße mit Doppeltipp** (bis 15.12.2026, ersetzt durch Regel 190;
    `RundenWahl` ist entfallen):
    ein Tipp wählt (wird Vorgabe), zwei Tipps binnen `DOPPELTIPP` (350 ms)
    starten, Start-Knopf und Enter starten mit der Vorgabe, 1–4 direkt.
109. **Antwortvergleich in den Übungsmodi** (`urteilen` in `core/text.js`):
    kurze Antworten automatisch wie bisher; lange (über drei Wörter, keine
    Rechnung) bewertet der Mensch (`SelbstUrteil` in `modes/gemeinsam.jsx`),
    außer sie stimmen wortgleich. **Pflichtbegriffe** (`karte.pflicht`, Text
    mit Kommas; in der Stapeldatei `pflichtbegriffe`): alle genannt =
    richtig, sonst falsch mit Liste. Nur Übungsmodi — im Abrufen bleibt
    Regel 1. In Lernen, Schreiben, Fragen und Test wird erst nach dem
    Urteil verbucht.
110. **Lernbalken in Stücken** (`StueckBalken` in `modes/Lernen.jsx`): sechs
    Teile, links gemeistert, rechts gesamt.
111. **Startseite, Reihenfolge** (1.12.2026, seit dem 15.12.2026 siehe 192): Ziel, Lernsnack, Heute,
    Nachprüfung (auch ohne Offenes), Zuletzt, Weitermachen (Regel 186),
    Prüfungen, Fächer, anstehende Karten zum Blättern (verbucht nichts), Chemie, Wochenbild,
    Vorschläge, Schnell. `core/vorschlaege.js`: `wochenbild` (Abrufe nur
    `flag: "normal"`, Lernzeit aus den Blöcken) und `lernvorschlaege`
    (höchstens drei; nennen nur Wege, nie Karten — Regel 7).
112. **Reaktionsgleichung des Tages** (`core/reaktionen.js`,
    `ui/Reaktion.jsx`): nur mit einem Fach, dessen Name „Chemie“ enthält
    (Startseite und Fachseite). Geprüft an der Atom- und Ladungsbilanz, nicht
    an einer gespeicherten Lösung; kürzbar zählt nicht als gelöst. Ladung
    ohne `^` ist einstellig („SO42-“ = Sulfat). Verbucht nichts, gelöst wird
    je Lerntag im Gerät gemerkt (`kk:reaktion`). Lösung erst nach zwei
    Versuchen. Ein Gerüst: Aufgaben in `AUFGABEN`, jede muss mit ihrer
    Lösung ausgeglichen sein (Prüfung).
113. **Tabellen über „Stapeldatei einlesen“** (`tabelleLesen` in
    `core/stapeldatei.js`): Was nicht wie JSON aussieht, wird als CSV
    gelesen, Trennzeichen nur eines (Tab vor ; vor ,). Spalte „Thema“ /
    „Abschnitt“ (oder bei drei Spalten ohne Kopf die erste) ergibt
    Abschnitte; ein leeres Thema übernimmt das obere.
114. **Quizlet** (1.12.2026): Am iPhone ist **Webarchiv** der empfohlene Weg
    (die Seite selbst, gelesen wie vom Quizlet-Knopf), PDF nur als Ersatz.
    Telefon-PDF: Ein Seitenwechsel beginnt einen Block; zusammengelegt wird
    nur, wenn ein Teil allein eine Zeile ist. Die Durchsicht hat je Zeile
    Seiten tauschen, an die vorige hängen, ab hier eine Zeile weiter
    (`core/durchsicht.js`). `Menue` klappt nach oben, wenn unten kein Platz
    ist.
115. **Verpixeln** (`core/verpixeln.js`; der Pinsel ist seit dem 3.12.2026
    durch Bildmasken ersetzt, siehe 140 — was schon verpixelt ist, bleibt
    samt „Original“): speichert ein **neues** Bild, das erste Original steht in `termImageOriginal` /
    `defImageOriginal`. Wer Bilder zählt, nimmt `bilderDerKarte` — sonst
    räumt der Aufräumer das Original weg und der Abgleich lässt es liegen.
    Gelöscht wird nichts sofort (Kopien teilen Bilder). SVG lädt über
    `<img>`, mindestens 800 Punkte. Pinselstriche halten den Zug der Zeile
    auf (`stopPropagation`).
116. **Als App installieren** (`ui/installieren.js`, aus `main.jsx` früh
    geladen): `beforeinstallprompt` wird aufgehoben; ohne das zeigt die
    Zeile in den Einstellungen die Schritte (Safari: Zum Home-Bildschirm,
    Edge: Apps). Läuft Anchor als App, fehlt die Zeile.
117. **Zuordnen mit Hundertsteln** (`zeitGenau` in `util.js`, Uhr über
    requestAnimationFrame) und Bestzeit im Kopf. **iPad**: Über 860 px Breite
    deckt `body::before` den Bereich unter der Statusleiste ab (nicht am
    Gerät geprüft).

## Maßnahmen der Recherche vom 1.12.2026

Grundlage: Literaturrecherche (Prompt des Nutzers vom 1.12.2026). Jede
Änderung soll **mehr echte Abrufe** oder **eine genauere Selbstbewertung**
bringen. Jede Verhaltensänderung hat einen Schalter (Einstellungen → Lernen →
„Nach der Recherche“) und einen **Stichtag** (`einstellungen.massnahmenSeit`);
jede Antwort im Abrufen trägt `reviews.massnahmen` (welche galten). Liste,
Schalter und Stichtage: `core/massnahmen.js`. **Eine Maßnahme kommt erst mit
ihrem Commit in `MASSNAHMEN`** — sonst begänne ihr Stichtag vor dem Bau.

118. **M3 Klausur-Takt**: Klausurgewicht höchstens ×2 (`KLAUSUR_HOECHSTGEWICHT`,
    abgeschaltet ×5); `wirksameRetention` hebt vor Prüfungen **nicht** mehr an
    (vorher bis 0,97 in 60 Tagen; `anheben: true` nur bei Schalter aus) und
    klemmt auf 0,70–0,99. Zielbehaltung je Fach: einmaliger Vorschlag auf der
    Fächerseite (`RetentionVorschlag`, `retentionVorschlaege`, am Namen;
    `retentionEmpfehlungGezeigt`). Gemeinsames Tageslimit neuer Karten
    (`neuGesamtProTag`, 0 = aus): gesetzt über `planVorgabenSetzen` im
    Datenspeicher, gelesen von `baueSitzung`/`heuteAnstehend` als Vorgabe —
    so rechnen alle 17 Aufrufer gleich. Die Fachkacheln zeigen weiter ihr
    eigenes Limit; die Summe kann darum über der Gesamtzahl liegen.
119. **M2 Einschätzung nach dem Antworten** (`core/ablauf.js`): tippen →
    Einschätzung (deckt auf) → bewerten, im Abrufen und im Lernsnack; gleich
    viele Entscheidungen. Wiedervorlagen ohne Einschätzung. Die
    Erinnerungszeit endet mit dem Antworten (`erinnerungVorbei`). Der neue
    Stand im Lernsnack beginnt mit der **sichtbaren** Phase (`setze`), sonst
    sprang er beim ersten Tastendruck zur Einschätzung. Kalibrierung trennt
    `nachReihenfolge` (an `massnahmen.includes("m2")`), nie gemischt.
    „Sicher, aber falsch“ auch nach einer Woche (`sicherAberFalschGestern({
    woche })`, Lerntag vor 7 Tagen). Der Oberflächentest folgt der neuen
    Reihenfolge (Knopf „Antwort fertig“).
120. **M1 Kernpunkte** (`core/kernpunkte.js`): Zeilen mit `•` auf der
    Rückseite → Abhakliste nach dem Aufdecken (Abrufen und Lernsnack, nicht
    Mehrschritt). Vorbelegung alle = Gut, ≥ Hälfte = Schwer, sonst Nochmal;
    Enter nimmt sie, jede andere Note überschreibt. Leeres Feld + Kernpunkte:
    kein „Leicht“. `reviews.kernpunkte = { anzahl, abgehakt, vorbelegt,
    gewaehlt }`. Die Vorbelegung kommt aus dem Abhaken, nie aus der Eingabe
    (Regel 1). Editor: Knopf „• Kernpunkt“. Karten ohne `•` exakt wie bisher.
121. **MA Runden**: Abrufen hatte es (Regel 93). Karteikarten-Stand trägt
    jetzt `lerntag`; Hinweis „Fortgesetzt … Neu beginnen“. Seit dem
    16.12.2026 gilt er 30 Lerntage (`standGilt`, Regel 193), vorher verfiel
    er um 4 Uhr.
122. **M4 Mindesttag und Brücke**: `tagesArt` (voll ab 15, gehalten ab
    `mindesttagAbrufe`, Vorgabe 5; kein Schalter, nur die Schwelle); halbe
    Flamme, gestrichelter Tag im Fortschritt. Brücke (`core/bruecke.js`,
    `Bruecke` in `modes/gemeinsam.jsx`): nach Karteikarten, Lernen, Test bei
    ≥ 80 % und ≥ 3 richtigen Karten, die bis in 3 Lerntagen fällig sind, ein
    Angebot → `/abrufen/alle/bruecke/<schlüssel,…>`. Noch nicht Fälliges wird
    dort als Übung verbucht (`aufgabe.vorgezogen`). Vermerk in
    `einstellungen.brueckenLog`.
123. **M5**: falsch frühestens nach 8 Karten (`WERTE_SPAET`, `werteFuer`),
    sonst am Rundenende, aber in der Runde. Problemkarte = vier frühere
    „Nochmal“ im Abrufen (`istProblemkarte`, je Richtung); beim nächsten
    Fehler eine Leiste in der Knopfzone (Zerlegen → Editor an der Karte,
    Merkhilfe/Frage schärfen → „Karte bearbeiten“, Später). Blockiert nicht.
124. **M8**: KI-Vorschlag im Entwurf erst nach der eigenen Rückseite, nur zum
    Vergleich, ohne „In mein Feld übernehmen“ (`kiNurFragen`).
125. **M6 Thema abrufen** (`modes/Thema.jsx`): Titel, frei schreiben oder
    sprechen (Aufnahme nur zum Nachhören), dann alle Kernpunkte abhaken;
    `sessions` mit `modus: "thema"`. Ohne Planwirkung.
126. **M9 Aufgabe** (`core/aufgabe.js`, `modes/Aufgaben.jsx`): Art
    `aufgabe` mit `operator`, `minuten`; Rückseite = Erwartungshorizont
    `• (3) …`. **Keine Richtungen** (`richtungenFuer` → []) und **nicht übbar**
    — sie kommt nur im Modus „Aufgaben“ vor. `sessions` mit `modus:
    "aufgabe"`, Punkte und Dauer. Kacheln je Stapel über `modiFuer` (Thema nur
    mit Kernpunkten, Aufgaben nur mit Aufgaben).
127. **M7 Prüfungsdeckel** ist nicht gebaut: erst nach Rückfrage (der Prompt
    brach dort ab).
128. **Prüfen vor dem Commit**: `npm run lint` findet keine undefinierten
    Namen. Zusätzlich `npx eslint src --rule '{"no-undef":"error"}'` laufen
    lassen, und den Ausgang der Prüfungen wirklich auswerten (am 1.12. ging
    ein Commit mit zwei roten Prüfungen durch, weil eine Pipeline grün war).
129. **Importierte Namen nicht mit Ortsnamen kreuzen.** In den Karteikarten
    heißt die abgefragte Richtung `aktiv`; das importierte `aktiv` aus
    `massnahmen.js` wurde davon überdeckt, und jedes Wischen stürzte ab
    (schwarze Seite). Weder Lint noch `no-undef` sehen das. Dort heißt der
    Import `massnahmeAktiv`; der Oberflächentest wischt seitdem einmal.
130. **Überschriften ziehen** (Editor): Griff links (`griff` aus
    `ui/ziehen.js`, zieht sofort, auch am Telefon). `kartenGliedern` ordnet
    dabei auch `stapel.abschnitte` neu (`ausFolge().abschnitte`,
    `abschnitteOrdnen`). Gezogen wird die Überschrift allein; die Karten
    darunter gehören danach zu ihr. Ganze Blöcke rücken weiter die Pfeile.
131. **Eingeklammerte Fächer** (Punkte, 1.12.2026): `notenfach.eingeklammert`
    → `zaehltMit` in `core/noten.js` filtert Halbjahres- und Gesamtschnitt,
    Bedarf, Verschenktes und damit Abi und Ziele. Sichtbar bleibt das Fach
    (lila gestrichelt, Punkte in Klammern), `klammerWirkung` sagt, was es
    mitgezählt am Halbjahresschnitt änderte. Neue Schnitte immer über
    `zaehltMit`, nie über `!f.deleted` allein.
132. **Reaktionsgleichung**: Hinweise und Lösungsweg rechnet `core/reaktionen.js`
    aus der Aufgabe (`hinweise`, `loesungsweg`), nie von Hand — neue Aufgaben
    brauchen nur `links`, `rechts`, `loesung`. „Ich komme nicht drauf“ zeigt
    die Lösung, zählt nicht als gelöst. Auf der Startseite abschaltbar
    (`reaktionAufStart`).
133. **Erscheinungsbilder als Datei** (`bilderAlsDatei`/`bilderAusDatei`,
    Format `anchor-erscheinungsbilder`): Was der Nutzer schickt, kommt als
    neuer Eintrag in `PALETTEN`; nur bekannte Gestaltungsschlüssel.
134. **Daten gehören einem Konto** (`core/konto.js`, 2.12.2026): Das Gerät
    trägt `wolkeKonto = { id, email }`. `abgleichen` läuft nur bei passendem
    Konto; sonst wirft es einen Fehler mit `.konto = { lage, gebunden,
    aktuell }` (`fremd`, oder `unklar` für Geräte, die vor dieser Fassung
    schon abgeglichen hatten), und `App.jsx` (`kontoKlaeren`) fragt: bei
    `unklar` einmal, wem sie gehören; bei `fremd` „Für … neu beginnen“
    (Sicherungsdatei herunterladen, `datenFuerKontowechselLeeren` mit Kopie
    in der Sicherungsdatenbank, persönliche Merker im Gerät weg,
    `kontoNeuBeginnen` → voller Abgleich) oder „Abmelden“. Vor dem Abmelden
    gleicht Einstellungen → Cloud noch einmal ab. Vorher gingen nach einem
    Kontowechsel die zuletzt geänderten fremden Daten ins neue Konto.
135. **Zahlen hängen auch an der Uhr** (`offen` in `core/store.jsx`, 2.12.2026):
    Neu gezählt wird alle fünf Minuten und beim Zurückkehren in die App, gleiche
    Zahlen geben dasselbe Objekt. Vorher nur bei geänderten Daten — in der
    offenen App am PC stand morgens die Zahl vom Vorabend.
136. **Richtungen nie als `td`/`dt` hart schreiben.** Lückentexte haben `c1`,
    `c2` …, Aufgaben keine: immer `richtungenFuer(karte, stapel)`. Die
    Stapelzeilen zeigten Lückentexte sonst immer als „Neu“.
137. **Lernstände gelöschter Karten bleiben in `zustaende`.** Wer zählt, nimmt
    `zustaendeImPlan` oder geht über die Karten, nie `Object.values(zustaende)`.
    Neben „Karten“ steht eine Zählung je Karte (`stapelKartenStand`: schwächste
    Richtung, fällig wenn eine fällig ist), sonst ergaben die Stufen das Doppelte.

138. **Wirkung der Maßnahmen** (`core/wirkung.js`, Seite `#/auswertung`,
    3.12.2026): je Maßnahme echte Abrufe *mit* ihr gegen *ohne* sie (aus
    `reviews.massnahmen`). Urteil erst ab `MINDESTENS` (30) je Seite, „wirkt“
    nur bei nicht überlappenden Wilson-Bereichen (95 %). Ein Vorher-Nachher-
    Vergleich, kein Experiment — so steht es auch auf der Seite. Behaltensquote
    zählt nur Wiederholungen an einem späteren Lerntag, nie Lernschritte.
139. **Eigene Planer-Parameter** (`core/optimierer.js`, 3.12.2026): Mustersuche
    über die 21 FSRS-Parameter gegen den Log-Verlust der eigenen Historie,
    mit Zug zu den Vorgaben; ab `MINDEST_WIEDERHOLUNGEN` (300). Jede fünfte
    Abfrage (fest nach Kennung) rechnet nicht mit und dient als Prüfmenge;
    „empfohlen“ nur, wenn es dort besser wird. Übernommen wird nur per Knopf,
    in `einstellungen.planerParameter = { w, seit, … }`. Wirksam über
    `parameterSetzen` in `fsrs.js`, gesetzt **nur** vom Datenspeicher (Laden,
    `setzeEinstellungen`, Einlesen einer Sicherung). Bestehende Lernstände
    werden nicht neu gerechnet. Antworten mit eigenen Parametern tragen
    `reviews.planer = "eigen"`. Regel 2 gilt weiter: Der Aufschlag wirkt aufs
    Ergebnis, die Historie wird nur gelesen.
140. **Bildmasken statt Pinsel** (`core/masken.js`, `ui/Maskieren.jsx`,
    3.12.2026): Rechtecke als Daten an der Karte, `masken: { <bild>: [{ id,
    x, y, b, h }] }` in Anteilen 0–1, geschlüsselt nach Bild (Seitentausch
    und Kopie nehmen sie mit; ein neues Bild nimmt die alten weg,
    `maskenOhneBild`). `Bild` in `basis.jsx` legt sie **überall** darüber
    (`useMaskenVerzeichnis`) — kein Modus muss davon wissen, also verrät
    auch kein Übungsmodus die Lösung. Nur mit `aufgedeckt` heben sie sich
    (Abrufen nach dem Aufdecken, Lösungsbilder; der Lernsnack zeigt das
    Fragebild auf der Lösungsseite noch einmal offen). Teilen sich Kopien
    ein Bild, gelten die Masken der ersten Karte.

141. **Erstellen-Blatt** (`ui/Erstellen.jsx`, 3.12.2026, Wunsch des Nutzers):
    Neuer Stapel → Ordner → Klausur → Fach. „Neuer Stapel“ fragt danach,
    woraus; „Selbst schreiben“ steht hervorgehoben (`.hervor`) vor Bild,
    Text, Quizlet. „Ordner“ legt mit Namen und Fach an (ein Ordner mit
    `subjectId`, Regel 51) und öffnet das Fach. „Karten zu einem Stapel“ ist
    dafür entfallen.
142. **Fächer umordnen** (3.12.2026): `subjects.reihenfolge`, ohne Schema;
    `faecherSortiert` (`core/ordnen.js`) im Datenspeicher, also überall
    dieselbe Folge, `faecherOrdnen` schreibt nur Verschobene. Gezogen wird
    auf der Fächerseite mit `useZiehen({ gitter: true })`: Die Kachel folgt
    dem Zeiger in beide Richtungen, Ziel ist die nächste Mitte
    (`zielImGitter`, `.zieh-ziel`). Maus sofort, Finger nach kurzem Halten.
    `anfassen` lässt die Zeile selbst ein `role="button"` sein (KLICKBAR),
    nur nichts darin — vorher ließ sich keine Kachel ziehen.

143. **Vorgegebene Erscheinungsbilder** (3.12.2026, vom Nutzer als Datei):
    Anchor grün, Grün, Blau, Nacht, Groß, Papier dunkel, Papier — erst die
    dunklen, dann die hellen; jedes legt auch `logoHintergrund` fest.
    **Anchor grün ist `STANDARD_GESTALTUNG`**, also der erste Start (Logo auf
    Grün). Weil die Vorgabe jetzt eine Grundfarbe hat, fallen in
    `gestaltungAus`/`istAktiv` nur *fehlende* Werte auf sie zurück, nie
    `null` („keine eigene Grundfarbe“) — sonst überdeckte sie jede Wahl von
    hell oder dunkel. Eigene Bilder, die eine Vorgabe doppeln (gleicher Name
    oder gleiche Werte), blendet `sichtbareBilder` aus; gespeichert bleiben
    sie. „Werkstatt“ und „Heft“ gibt es nicht mehr.
    Eigene Bilder tragen eine `beschreibung` und immer `logoHintergrund`
    (`neuesBild(…, { beschreibung, logo })`), lassen sich mit dem Stift
    umbenennen (`bildAendern`, `BildFormular` in `ui/Gestaltung.jsx`).
    Ältere ohne Logo-Angabe gelten als `logoVon` = Vorgabe, auch beim Wählen.

144. **Die Scrollstelle übersteht jeden Dialog** (`stelleMerken`/
    `stelleZurueck` in `basis.jsx`, 3.12.2026, Nutzer: nach dem Löschen
    einer Karte sprang der Stapel nach oben). `html.dialog-offen` sperrt mit
    `overflow: hidden`, und Safari am iPhone setzt dabei die Stelle zurück.
    Der erste Dialog merkt sie sich, nach dem letzten geht es dorthin zurück
    — sofort und nach zwei Bildern noch einmal, aber nur, wenn der `#`-Weg
    derselbe ist (sonst beginnt die neue Seite oben, `useWeg`). Im Chromium
    zeigt sich der Fehler nicht; geprüft wird, indem man im offenen Dialog
    selbst nach oben rollt.

145. **Am PC steht die Knopfzone unter der Karte** (`im-fluss`, 3.12.2026,
    Nutzer: die Bewertung lag am breiten Bildschirm weit unten). Gilt bei
    `useBreit()` und nebeneinander: `position: sticky; bottom: 0` im Fluss,
    der Platzhalter ist 0 hoch. Klebt also nur am Fensterrand, wenn die
    Lösung länger ist als das Fenster. Am Telefon bleibt Regel 95.
146. **Ende der Runde** (3.12.2026, Wunsch des Nutzers): Enter startet „Noch
    eine Runde“, 1–4 wählen ihre Größe (auch als Knöpfe). Tasten erst nach
    `ENDE_SPERRE` (700 ms) und nie aus `e.repeat` — die letzte Bewertung kam
    oft selbst per Enter. Die Wahl liegt in `naechsteGroesse`, **nicht** in
    `groesse`: deren Wechsel baut im Effekt sofort eine neue Sitzung.
    `sitzungBauen(g)` nimmt die Größe als Argument. Ohne Wahl bei Endspurt,
    Brücke und ganzem Stapel.
147. **Reaktionsgleichung mit Namen** (3.12.2026): Jede Aufgabe trägt `titel`
    und `namen` (erst links, dann rechts); `namenZeigen` verdeckt den Namen
    des fehlenden Teilchens bis gelöst oder aufgegeben (sonst stünde die
    halbe Antwort da). Neue Aufgaben, etwa aus einem geschickten Pool
    (Prompt in `notizen/Skripte/`), prüft `aufgabePruefen`; der Test ruft
    es für jede Aufgabe in `AUFGABEN`.
148. **Noten werden beim Abgleich je Leistung gemischt** (`notenMischen` in
    `core/abgleich.js`, 3.12.2026, Nutzer: am Handy eingetragene Noten
    fehlten am PC). Ein Fach eines Halbjahres ist ein Datensatz; nach der
    allgemeinen Regel ersetzte der jüngere den älteren ganz — samt der Noten
    des anderen Geräts. Jetzt trägt jede Leistung `geaendert`, gelöschte
    stehen in `notenfach.entfernt` (Kennung → Zeit), und `cloud.js` mischt
    die Ablage `noten` statt `zuUebernehmen`. Weicht das Gemischte vom
    Geholten ab, bekommt es einen neuen Stempel und geht wieder hinaus.
    Leistungen werden **nur** über `leistungAnlegen/-Aendern/-Loeschen` in
    `bestand.js` geändert, sonst fehlt der Stempel.
149. **Fachpunkte wie auf dem Zeugnis** (`zeugnisPunkte`, 3.12.2026): ab ,5
    aufgerundet (mit kleiner Zugabe gegen Rechenreste). `fachPunkte().punkte`
    ist diese ganze Zahl, `genau` der Schnitt dahinter. Alle Schnitte, Ziele,
    Bestfall und „nächste Arbeit“ rechnen mit den Zeugnispunkten. Die Anzeige
    folgt `einstellungen.punkteAnzeige` (beide | gerundet | genau, Wahl unten
    auf der Punkte-Seite, `punkteAnzeige()`); „genau“ ändert nur die Anzeige.
    Auch die Schnitte gibt es genau (`halbjahrSchnitt`/`gesamtSchnitt` mit
    `{ genau: true }`, aus den ungerundeten Fachschnitten; `uebersicht`
    liefert `schnittGenau` und `gesamt.genau`). Sie folgen derselben Wahl,
    mit einer Nachkommastelle (zwei wollte der Nutzer nicht). Abi und Ziele
    bleiben bei den Zeugnispunkten.
150. **Dialoge hängen an `document.body`** (`createPortal` in `Dialog`,
    `basis.jsx`, 3.12.2026). Ein Element mit `view-transition-name`,
    `transform` oder `opacity` < 1 bildet eine eigene Ebene; ein Dialog darin
    kommt mit keinem `z-index` darüber hinaus. „Karte bearbeiten“ steht im
    Frageblock des Abrufens (`.abruf-frage`, Seitenübergang), und die
    Knopfzone lag über dem Dialog. Die Farben liegen am Wurzelelement, also
    sieht der Dialog im Portal gleich aus.
151. **Reaktionsgleichungen nach Stufe** (3.12.2026, Wunsch des Nutzers):
    Jede Aufgabe trägt `stufe` 1–3 (leicht, mittel, schwer — alles
    Abiturniveau, „schwer“ heißt Redox in saurer Lösung mit H3O+ und große
    Zahlen). Gewählt wird in der Kachel und unter Einstellungen → Lernen
    (`reaktionStufe`: alle | leicht | mittel | schwer, je Gerät);
    `vorratFuer` filtert, eine leere Stufe gibt alle. Der Prompt für mehr
    Aufgaben wird gebaut, nicht abgeschrieben (`core/reaktionenPrompt.js`):
    Die Liste vorhandener Kennungen kommt aus `AUFGABEN`, Stufe und Themen
    aus der Wahl. Kopieren unter Einstellungen → Lernen; die Datei kommt
    weiter über den Chat herein (kein offenes Fenster, Regel 5).
    Die Aufgaben selbst stehen als reine Daten in `core/reaktionen-vorrat.js`;
    ein geschickter Pool wird mit `node werkzeug/reaktionen-einlesen.mjs
    <pool.json> [--schreiben]` geprüft und geschrieben: die elf ersten
    Aufgaben bleiben, Dubletten zu ihnen (gleiche Stoffe, `gleicheReaktion`)
    und im Pool fallen heraus, `thema` wird nicht übernommen.
    Seit dem 4.12.2026 steht der Pool des Nutzers darin (151 Aufgaben: die
    elf und 140 aus dem Pool; `zink` und `permanganat-oxalsaeure` sind
    dabei entfallen). Das Werkzeug versteht auch dessen Form (`aufgabe`
    statt `titel`, Formeln als `{ k, formel }`, ohne Namen): Namen kommen
    aus `werkzeug/stoffnamen.json`, ein unbekannter Stoff macht die Aufgabe
    mangelhaft, statt dass ein Name geraten wird. `hinweis` steht vor den
    gerechneten Hinweisen, `erklaerung` nach dem Lösen über dem Lösungsweg;
    die elf bekommen beides von ihrer Dublette im Pool. Teilgleichungen mit
    Elektronen (`e^-`: keine Atome, Ladung −1) sind erlaubt.
152. **Der Abgleich holt auch von sich aus** (`core/abgleichtakt.js`,
    4.12.2026). Vorher lief er nur beim Start, 20 s nach einer Änderung und
    beim Verlassen — eine offene App (PC, iPhone aus dem Hintergrund) holte
    nie, was andere Geräte geändert hatten. Jetzt auch beim Zurückkehren
    (ab `ZURUECK_NACH`, 30 s nach dem letzten) und alle `TAKT` (5 min),
    solange sichtbar. Wird während eines Laufs einer verlangt, folgt er
    gleich danach (`abgleichNochmal` in `App.jsx`), sonst ging die letzte
    Änderung vor dem Verlassen erst beim nächsten Öffnen hinaus. Neu geladen
    wird nur, wenn etwas kam (`neuLadenNoetig`) — sonst zeichnete der Takt
    alle fünf Minuten die ganze App neu.
153. **Sicherheitsregel im Bau** (`sicherheitsregel` in `vite.config.js`,
    4.12.2026, die App soll an die Klasse gehen): Content-Security-Policy als
    Meta im gebauten `index.html` — Skripte nur von der eigenen Adresse, kein
    eval, keine Plugins, kein fremdes `<base>`. Der Bau braucht kein eval;
    wer eine Bibliothek dazunimmt, die eines braucht, sieht es im
    Oberflächentest als Konsolenfehler. Nur im Bau, der Entwicklungsserver
    braucht ein eingebettetes Skript. HTML aus Karten geht nur durch KaTeX
    (ohne `trust`); kein weiteres `dangerouslySetInnerHTML`.
154. **Nie Daten ins Repo.** Das Projekt ist öffentlich. Am 4.12.2026 lag dort
    seit September eine Sicherung der ganzen Supabase-Datenbank (Konto,
    Passwort-Hash, Refresh-Token). `.gitignore` schließt Datenbank- und
    Sicherungsdateien jetzt aus; vor jedem Commit mit neuen Dateien
    `git status` lesen. Schlüssel (Cloud, Sprachmodell, Kurzbefehl, Push)
    liegen nur in eigenen Einträgen von `settings` und gehören nie in
    `einstellungen` — die stehen in jeder Sicherungsdatei. „Wer kann meine
    Daten sehen?“ steht in `core/hilfe.js` (`datenschutz`).

155. **Nur Eingeladene kommen in die Cloud** (`wolke.sql` Fassung 7,
    4.12.2026, Wunsch des Nutzers: „erst mal nur ich lege Zugänge an, aber
    nicht zu kompliziert“). Ein Auslöser vor jedem neuen Konto
    (`anchor_anmeldung_pruefen`) lässt nur Adressen aus `anchor_einladung`
    durch; ein leeres Projekt nimmt das erste Konto, und das wird Verwalter
    (`anchor_verwalter`; beim Ausführen der Datei das älteste Konto, falls
    keiner da ist). Beide Tabellen sind für die App gesperrt, alles geht über
    Funktionen, die selbst prüfen. Supabase meldet einen abgelehnten Versuch
    nur als „Database error saving new user“; `uebersetze` macht daraus die
    Einladungsmeldung. In der App: `Einladungen` in Einstellungen → Cloud,
    nur beim Verwalter sichtbar. „Allow new users to sign up“ bleibt an,
    „Confirm email“ auch. `test/wolke.test.js` prüft, dass jede
    `rpc("…")` der App in wolke.sql steht. Geprüft wurde die Datei zudem an
    einem echten Postgres mit nachgebautem `auth`-Schema.
156. **Konto löschen** (`kontoLoeschen` in `cloud.js`, `anchor_konto_loeschen`):
    erst die Vorprüfung (`nur_pruefen`; der letzte Verwalter eines Projekts
    mit weiteren Konten darf nicht), dann die Dateien über die
    Speicher-Schnittstelle (SQL darf `storage.objects` nicht löschen), dann
    Konto und Zeilen per `on delete cascade`. Vorher wird abgeglichen; die
    Daten im Gerät bleiben. Bestätigt wird durch Eintippen von „löschen“.
157. **Kein stilles Umstellen der Cloud per Link** (`zugangUebernehmen`):
    Steht schon eine andere Adresse da, liegt der neue Zugang in
    `sessionStorage`, und die Einstellungen fragen mit beiden Adressen nach.
    `test/zugang.test.js`.
158. **Anchor läuft nicht eingebettet** (`main.jsx`): In einem fremden Rahmen
    steht nur ein Satz da. `frame-ancestors` ginge nur als Kopfzeile, und die
    setzt GitHub Pages nicht.
159. **Der Wächter** (`test/repo-datenschutz.test.js`) liest jede verfolgte
    Datei: keine Sicherungen oder `.env`, keine Adressen außer `x.de`,
    `example.*`, Absendern von Anthropic und GitHub, keine Tokens oder
    Schlüssel. Beispiele in Prüfungen darum mit kurzen, offensichtlich
    falschen Schlüsseln (`eyJ….abc-_.def`). Schlägt er an: nicht die Regel
    lockern, sondern die Datei.

160. **Stapel aus einer Datei** (`core/dateitext.js`, `ui/DateiEinfuhr.jsx`,
    6.12.2026, Wunsch des Nutzers): PDF, Word, PowerPoint, Excel,
    OpenDocument, Text/Markdown, Webseite. **Ohne neue Abhängigkeit**: ZIP
    über `DecompressionStream("deflate-raw")` (Safari ab 16.4), XML über
    Suchmuster, PDF über das vorhandene pdf.js (`pdfjsLaden`, weiter lazy).
    Alles wird zu Bausteinen (Überschrift, Absatz/Punkt, Tabellenzeile), dann
    zu Text (Zeile je Absatz, Tabulator zwischen Zellen, Leerzeile zwischen
    Absätzen) und Abschnitten. Drei Wege, gewählt vom Menschen: **Liste**
    (Durchsicht wie „Aus Text“), **Überschriften als Fragen** (Entwürfe mit
    `herkunft: "datei"`, Auszug höchstens 1500 Zeichen; übernommen zählen sie
    als `selbst`), **Sprachmodell** (`KiGenerator` mit `anfang`). Aus
    Fließtext entstehen nie fertige Karten — die Rückseite bleibt eigene
    Arbeit (Leitsatz, M8). Der Stapel entsteht erst beim Anlegen und heißt
    wie die Datei; eine Stapeldatei (.json) geht an `StapeldateiEinfuhr`
    (`anfang`). `.doc`/`.ppt` und Pages/Keynote bekommen einen Hinweis statt
    eines Fehlers. Der Dialog lädt lazy (er bringt den Generator mit).
    „Aus Text“ und der Generator können ebenfalls eine Datei lesen.
    `test/dateitext.test.js` baut die Office-Dateien selbst.

161. **Bildmasken am Telefon** (`ui/Maskieren.jsx`, 6.12.2026, Nutzer: Bild
    zu klein): Der Dialog füllt am Telefon den ganzen Schirm
    (`.masken-schleier`), das Bild wächst bis zur Fläche (Container-Einheiten
    und `--verh`, das Seitenverhältnis aus `naturalWidth/-Height`; nie
    verzerren, sonst lägen die Masken daneben). Zoom 1×–4× mit Scrollen;
    vergrößert gibt es „Masken“ und „Verschieben“, weil ein Finger sonst nicht
    zwischen Zeichnen und Scrollen unterscheiden kann. Beim Zoomen bleibt die
    Mitte des Ausschnitts stehen.
162. **Bei offener Tastatur keine festen Leisten** (`ui/tastatur.js`,
    `html.tastatur-offen`): Safari am iPhone hängt feste Elemente an den
    Layout-Ausschnitt; beim Tippen schwamm die Navigierleiste mitten im Bild.
    Nur bei grobem Zeiger, nur für Tippfelder (nicht Schalter, Knöpfe,
    Auswahl); Fußleiste, +-Knopf und Rundenleiste treten beiseite.
    Fokus allein reicht nicht: Die Startseite setzt ihn von sich aus in den
    Lernsnack, ohne dass am iPhone eine Tastatur aufgeht — die Leiste war
    dann nach Start → Fächer → Start weg. Es zählt nur, wenn zugleich der
    `visualViewport` über 120 Punkte kleiner ist als das Fenster.
163. **Lückentext anlegen** (`LueckenHilfe` in `ui/Bearbeiten.jsx`,
    `lueckeSetzen` in `core/model.js`, Hilfe-Frage `lueckentext`): Wort
    markieren, „Lücke“ tippen → `{{…}}`; noch einmal in der Lücke hebt sie
    auf. Darunter Zahl der Lücken und eine Vorschau mit Nummern. Der Knopf
    hält den Fokus (pointerdown/mousedown abfangen), sonst ginge die
    Markierung verloren. `test/luecke.test.js`.
164. **Auswertung** (`ui/Auswertung.jsx`): je Kennzahl ein Kopf mit dem
    Urteil als Marke, darunter mit/ohne als zwei gleich breite Spalten
    (`.wirk-*`). Auch die Tageslast hat diese Gestalt. Vorher floss alles in
    eine Zeile und brach am Telefon mitten in den Zahlen um.
165. **Tonwelle beim Sprechen** (`ui/Tonwelle.jsx`, `pegel` in `core/ton.js`,
    6.12.2026, Wunsch des Nutzers): Während einer Aufnahme bleibt der Knopf
    „Selbst sprechen“ an seiner Stelle und in seiner Breite, behält das
    Mikrofon (rot) und zeigt statt des Textes eine kleine Welle und die Zeit;
    ein Tipp beendet. Die Balken bekommen ihre Höhe direkt ans Element (kein
    React-Zustand je Bild). Der AudioContext entsteht **im Tipp**, sonst
    bleibt er am iPhone stumm; die Analyse hängt nicht am Ausgang (sonst
    hörte man sich selbst). Die Aufnahmeuhr rechnet aus `Date.now()` und
    beendet außerhalb des Zustandsaktualisierers (Fallstrick 2).
166. **Absätze im Kartentext** (`Formel`, 7.12.2026, Nutzer: im Abrufen
    fehlten sie): Enthält ein Text Zeilenumbrüche, legt `Formel` ihn in
    `.absaetze` (`white-space: pre-line`). Da jeder Kartentext durch `Formel`
    läuft, gilt das in allen Modi; ohne Umbruch bleibt alles wie vorher.
167. **Selbstlauf der Karteikarten** (`core/selbstlauf.js`, 7.12.2026, Wunsch
    des Nutzers: „zwingt schnelles Abrufen“): Denkzeit und Lesezeit richten
    sich nach der gewichteten Wortzahl der Seite, die aufgedeckt wird
    (`zeitenFuer`, Grenzen in `WERTE`), Tempo Ruhig/Normal/Zügig je Gerät
    (`useMerker("selbstlaufTempo")`). Ein Balken über der Karte zeigt die
    restliche Zeit — nicht auf der Karte, die dreht sich um die Querachse.
    Steht still, solange die Seite verborgen ist. Eine vom Selbstlauf
    umgedrehte Karte wird **ohne Erinnerungszeit** verbucht (`vonSelbst`),
    sonst stünde die Denkzeit als Messung in der Historie und verschöbe die
    Wiedervorlage. Übungsmodus: keine Terminwirkung.
168. **Antworten über den Masken** (`maskenAntwort` in `core/masken.js`,
    7.12.2026, Wunsch des Nutzers): Im Abrufen liegt vor dem Aufdecken über
    jeder Maske des Fragebilds ein Feld (`eingaben`/`aufEingabe` an `Bild`,
    nur dort gesetzt, kein anderer Modus bekommt Felder). Danach steht das
    Getippte über seiner Stelle und, nummeriert, als „Deine Antwort“; es
    zählt als Eingabe (`ohneEingabe`, „Leicht“). Bewertet wird weiter vom
    Menschen (Regel 1). Der Stand gilt nur für den Schlüssel seiner Karte.
169. **Die Karteikarte wächst mit der längeren Seite** (7.12.2026, Nutzer
    mit Bildschirmfoto): Beide Seiten liegen im selben Rasterfeld
    (`grid-area: 1 / 1`), nicht mehr absolut in fester Höhe;
    `--kartenhoehe` ist nur noch die Mindesthöhe. Vorher quoll ein langer
    Text oben und unten heraus und „Selbst sprechen“ lag auf „Noch üben“ /
    „Weiß ich“. Am Telefon ist langer Text 19 Punkte groß (die Regel für
    23 Punkte stand dahinter und hob `.lang` auf).
170. **Bilder vergrößern** (`vergroessern` an `Bild`, 7.12.2026, Wunsch des
    Nutzers): In den Übungsmodi (über `Seite` in `modes/gemeinsam.jsx`, also
    auch Karteikarten) öffnet ein Tipp aufs Bild ein bildschirmgroßes
    Fenster; ein Tipp darauf schließt. Die Masken kommen mit und bleiben zu,
    solange sie es auf der Karte sind — Vergrößern ist kein Weg an der Lösung
    vorbei. Größe aus dem Seitenverhältnis (`naturalWidth/-Height`, `--verh`,
    Container-Einheiten), nie verzerrt. React-Ereignisse laufen durch das
    Portal zurück in den Baum: Die Hülle `HALTEN` hält Klicks und Zeiger auf,
    sonst drehte jeder Tipp im Fenster die Karte und ein Zug finge ein Wischen
    an. Im Abrufen nicht eingeschaltet.
171. **Wiedervorlage auch nach der Uhr** (`zeitlichVorziehen` in
    `core/wiedervorlage.js`, 7.12.2026, Nutzer: „es dauert zu lange, bis die
    falschen Dinge wieder abgefragt werden“). Ein falscher Eintrag trägt
    `faelligAb` und `seit`; nach jeder Bewertung (Abrufen, Karteikarten)
    holt die Uhr den am längsten fälligen an die nächste Stelle, wenn seine
    Zeit um ist und genug Karten dazwischen lagen: `ZEIT_FALSCH_MS` 40 s und
    `ZEIT_MIN_KARTEN` 2, mit M5 60 s und 3. Der Abstand in Karten (Regel 70,
    M5) bleibt der späteste Zeitpunkt — bei langen Antworten waren acht
    Karten mehrere Minuten. Nur die Reihenfolge, nie die Termine. Einträge
    ohne Zeitstempel (Runden von vorher) bleiben, wie sie waren.
172. **Hinweise im Abrufen erst nach zehn Sekunden** (`hinweisFrei`,
    `HINWEIS_NACH_MS` in `core/ablauf.js`, 7.12.2026, Wunsch des Nutzers):
    Vor dem Aufdecken erscheint „Hinweis zeigen“ erst nach zehn Sekunden
    sichtbarer Zeit an der Karte (Zeit im Hintergrund zählt nicht), je
    Erscheinen neu (Schlüssel und Stelle, also auch bei der Wiedervorlage).
    Genutzt: `reviews.mitHinweis`, und kein „Leicht“ (`leichtErlaubt(…,
    mitHinweis)`) — sofort gewusst ist es dann nicht. In den Karteikarten
    bleibt der Hinweis sofort da (ausdrücklich so gewünscht).
173. **Die Zeile unter den Karteikarten zählt Karten, nicht Versuche**
    (`standJeKarte` in `core/wiedervorlage.js`, 8.12.2026, Nutzer: zweimal
    nicht gewusst, dann gewusst — unten standen weiter „2 falsch“). Je
    Karte gilt ihre letzte Antwort. Die Runde selbst war richtig; die
    Fehlerzahl am Ende (`zusammenfassung().fehler`) zählt weiter Versuche
    und heißt darum „Fehler“, nicht „falsch“.
174. **Lösungsseite mit offenem Maskenbild** (`loesungsBild` in
    `core/masken.js`, 8.12.2026): eigenes Lösungsbild, sonst das Fragebild
    offen, wenn es Masken trägt. Gilt in Karteikarten (Rückseite),
    Karteikarten-Vorschau und Lernsnack. Im Abrufen lassen sich Frage- und
    Lösungsbild **nach** dem Aufdecken vergrößern, vorher gehört der Tipp
    den Maskenfeldern. In Maskenfeldern springt Enter ins nächste Feld, im
    letzten gilt es der Seite (Antwort fertig); die Leertaste deckt dort nie
    auf (vorher: „New York“ deckte beim Leerzeichen auf).
175. **Zurück zur Eingabe** (`eingabeWiederOffen` in `core/ablauf.js`,
    8.12.2026, Wunsch des Nutzers): Mit M2 führt von der Einschätzung
    „Weiterschreiben“ (Rücktaste) zurück ins Tippen, Eingabe und Maskenfelder
    bleiben. Die Lösung war noch nicht zu sehen, also bleibt es ein Abruf.
    Die Erinnerungszeit läuft weiter, wo sie stand (`fortsetzen` in
    `ui/stoppuhr.js`). Nie beim Rechenweg. Im Lernsnack als Stift im Kopf.
176. **Rückgängig in den Karteikarten** (`antwortZuruecknehmen` in
    `bestand.js`, 8.12.2026): zehn Sekunden, Taste Z; Antwort mit
    Löschvermerk, `progress` wie vorher, Folge, Stelle, Urteile und
    gemessene Zeit wie vorher. Die Sitzung (`sitzungMerken`) wird erst
    gemerkt, wenn nichts mehr zurückzunehmen ist — oder sofort beim
    Verlassen und bei „Noch eine Runde“ (`jetztMerken`), sonst ging sie
    verloren. Am Ende „Nur die nicht gewussten“ (`nichtGewusst` in
    `core/wiedervorlage.js`: letzte Antwort falsch) statt „Schwache üben“.
177. **„···“ in Abrufen und Karteikarten** (`ModusMenue` in
    `modes/gemeinsam.jsx`, 8.12.2026): eigene Einträge (Abrufen: Bewertungen
    dieser Runde), Tastenkürzel, Einstellungen. Taste „?“ öffnet die Kürzel.
    Die Listen (`ABRUF_KUERZEL`, `KARTEN_KUERZEL`) stehen neben den
    `useTastatur` des Modus — wer ein Kürzel ändert, ändert beide.
178. **Text in Akzentfarbe nur, wo der Akzent hell genug ist.** Im
    Erscheinungsbild „Anchor grün“ ist `--akzent` dunkelgrün; „Gut“ in der
    Bewertung war darauf kaum lesbar. Die Note trägt jetzt `--ton-blau`.
179. **Akzent als Fläche, als Schrift, als Rand — drei Farben**
    (`lesbareFarbe`, `kontrast` in `core/gestaltung.js`, 8.12.2026, nach der
    UX-Durchsicht): `--akzent` ist nur noch Fläche (gefüllte Knöpfe,
    Schalter, Masken). Text und Symbole nehmen `--akzent-text` (≥ 4,5 : 1
    gegen Grund und Fläche), Ränder einer Auswahl, Fokus und Balken
    `--akzent-rand` (≥ 3 : 1). `anwenden` rechnet beide aus dem Akzent, im
    HSL-Raum heller oder dunkler, damit der Ton satt bleibt („Anchor grün“:
    #064237 → Schrift #0ea085). `.ton-blau` heißt Akzent-Schrift. Neue
    Regeln nie `color: var(--akzent)`. `test/gestaltung.test.js` prüft jedes
    vorgegebene Erscheinungsbild.
    Dazu aus derselben Durchsicht: **„Fragen“ ist Vollbild** wie die anderen
    Modi (vorher doppelte Logo-Leiste und Navigierleiste); der Hinweis in
    der Rückgängig-Leiste bricht um (`.rueckgaengig-hinweis`, die Leiste
    selbst ist `nowrap`); **die offene Runde steht auf der Startseite im
    Fluss** unter dem Lernsnack (`<RundenLeiste imFluss />`), sonst lag sie
    über dessen Feld und „Fertig“; auf anderen Seiten teilen Rundenleiste
    und +-Knopf eine Zeile (dann ohne das Wort „Fortsetzen“, nur Pfeil);
    Titel im Modus-Kopf und große Zahlen in `--schrift-karten`, nie fest
    `--serifen`; erster Start: „Erstes Fach anlegen“.

180. **Stapeldateien werden geprüft, bevor sie zum Nutzer gehen**
    (`core/stapelpruefung.js`, `werkzeug/stapeldatei-pruefen.mjs`, Skill
    `anchor-stapel`, 9.12.2026, Wunsch des Nutzers). `stapeldateiLesen`
    nimmt manches klaglos an, was dann kaputt erscheint: Ein einfacher
    Backslash in JSON wird bei `\f`, `\t`, `\b`, `\r`, `\n` still zum
    Steuerzeichen (`"\frac"` → „rac“), Formeln ohne Satz, ein einzelnes `$`,
    eine Lücke mitten in einer Formel. `stapelPruefen` meldet das als
    `warnungen` (KaTeX nur, wenn übergeben — der Kern lädt es nicht).
    Ausgang des Werkzeugs: 0 gut, 1 Fehler, 2 Warnungen. Der Skill bringt
    für Chats ohne Repository `scripts/pruefen.py` mit (ohne KaTeX); die
    Prüfung vergleicht dessen Meldungen mit dem Kern — wer eine Regel
    ändert, ändert beide.
    Dabei gefunden: Im Abrufen setzte der Lückentext nur die gesuchte Lücke
    als Formel, der Text darum stand mit rohen `$…$` da (`ClozeText`).

181. **{{…}} auf der Vorderseite heißt Lückentext, auf jedem Einleseweg**
    (`artBeimEinlesen`, `nurLueckenLoesungen` in `core/model.js`, 9.12.2026,
    Nutzer: „Beim Einlesen von Stapeln kommen oft diese Klammern“). Vorher
    wurde eine Karte nur dann Lückentext, wenn die Quelle `"art": "cloze"`
    sagte und (bei Tabellen) keine Antwortspalte hatte; sonst standen die
    Klammern wörtlich auf einer gewöhnlichen Karte. Jetzt entscheiden
    `karteLesen` (Stapeldatei, Tabelle) und `kartenAnlegenViele` (alle Wege:
    Text, Quizlet, Datei, Sprachmodell) gleich; ausdrücklich andere Arten
    bleiben. Wiederholt die Rückseite nur die Lösungen der Lücken, fällt sie
    weg. Was schon so drin war, stellt **Umstellung 3** um (`migrationen.js`);
    der alte Stand `td` dieser Karten zählt danach nirgends mehr
    (`zustaendeImPlan` geht über `richtungenFuer`), abgefragt wird je Lücke
    neu. Listen (Stapelansicht, Alle Stapel, Fehlerheft, Papierkorb,
    Einlese-Vorschau) zeigen Lückentexte mit `Vorderseite` aus `Formel.jsx`
    als nummerierte Marken statt mit Klammern. `test/luecken-einlesen.test.js`.
182. **Abrufen am Telefon, Platz** (10.12.2026, Nutzer mit Bildschirmfotos):
    Die Tastatur erkennt `tastaturOffen` (`ui/tastatur.js`) am größten je
    gesehenen sichtbaren Ausschnitt — in der iPhone-App schrumpft
    `innerHeight` mit, der alte Vergleich sah nichts, und die Zone stand über
    dem Feld. „Zeichen“ und „im Kopf geht auch“ stehen unter dem Feld, nicht
    in der Zone; `.mitte` mit Knopfzone hat keinen Rand für die (im Modus
    fehlende) Navigierleiste. „Selbst sprechen“ ist im Abrufen nur ein
    Mikrofon (`nurSymbol`). Der Fortschrittsbalken liegt in `.modus-oben` und
    klebt mit. `Menue` misst sich nach dem Öffnen und rückt vom Rand weg.
    `bewertungKnoepfe` kennt zusätzlich `raster` (2 × 2, `useAnordnung`;
    `useUntereinander` ist dort falsch, der Lernsnack zeigt nebeneinander).
183. **Ein „?“ öffnet nur seine Frage** (`ui/Hilfe.jsx`, 10.12.2026, Nutzer:
    aus „Stapel bearbeiten“ sofort zurück können): `#/hilfe/<frage>` zeigt die
    eine Frage mit dem Zurück-Pfeil direkt darüber, „Alle Fragen zur App“
    öffnet die Liste. Vorher rollte die Liste zur Frage, der Pfeil lag außer
    Sicht.
184. **Knopfzone über der Tastatur** (Abrufen, 10.12.2026, Nutzer: „ist nicht
    genug Platz?“): Bei offener Tastatur bleibt die Zone sichtbar
    (`.ueber-tastatur`), ihr `top` wird aus `visualViewport` gerechnet
    (offsetTop + height − Zonenhöhe), bei `resize` und `scroll`. Der Kopf
    (`.modus-oben`) folgt der Oberkante des sichtbaren Teils über
    `--vv-oben`, sonst schob Safari ihn unter die Statusleiste. Liegt das Feld
    hinter der Zone, rollt die Seite nach. Nur am Gerät prüfbar.
185. **Karteikarten: nach oben wischen = „gewusst, mit Mühe“** (10.12.2026,
    Wunsch des Nutzers; Taste M). `wischAchse(…, { hoch: true })` liefert
    `"hoch"` nur für klar aufwärts; abwärts blättert die Seite weiter. Verbucht
    als Übung mit Note Schwer; `antworten({ muehe })` schiebt nichts ein,
    auch nicht wegen Langsamkeit. Am Ende bietet `mitMuehe` (letzte Antwort
    zählt) „Die … mit Mühe noch einmal“ an, neben „Nur die nicht gewussten“
    und dann auch „Beide zusammen“.
186. **Weitermachen mit den Karteikarten** (`core/weitermachen.js`,
    10.12.2026, Wunsch des Nutzers): Auf der Startseite steht nach „Zuletzt
    gelernt“ der Stapel, der zuletzt in den Karteikarten offen war, mit
    „Karte x von y“; ein Tipp öffnet `/stapel/<id>/karten`, und die
    Karteikarten setzen dort fort (Regel 121). Gemerkt in
    `kk:letzteKarteikarten`, Stand aus `kk:karteikarten:<id>`; verfallen
    (älter als 30 Lerntage, Regel 193) oder durch → keine Zeile. Die anstehenden Karten stehen dafür
    unter den Fächern. Seit dem selben Tag zeigt die Zeile die Karten des Stapels
    als Vorschau (wie „Anstehende Karten“), an der gemerkten Stelle, mit Knopf.
187. **Mehrere Stapeldateien auf einmal** (`ui/Stapeldatei.jsx`, 12.12.2026,
    Wunsch des Nutzers): „Stapeldatei einlesen“ nimmt mehrere Dateien, einen
    ganzen Ordner (Ablegen, rekursiv über `webkitGetAsEntry`; nur `.json`,
    `.csv`, `.tsv`, `.txt`, `istStapelDateiname`) oder Text, der aus dem Chat
    hineingezogen wird. Jeder Stapel hat Titel, Fach und Durchsicht für sich;
    unlesbare Dateien stehen mit ihren Fehlern da und werden übersprungen. Ein
    neues Fach, das mehrere Dateien nennen, entsteht nur einmal. Nichts ist
    gespeichert, bis „N Stapel anlegen“ gedrückt wird. `webkitGetAsEntry`-Einträge
    müssen vor dem ersten `await` geholt werden, sonst ist die Liste leer.
188. **Schreibt man am Handy, steht die Knopfzone im Fluss — entschieden am
    Fokus, nie an der Tastatur** (`.ueber-tastatur`, 15.12.2026, Nutzer mit
    vier Bildschirmvideos). Regel 184 setzte die feste Zone bei jedem Rollen
    des sichtbaren Ausschnitts neu, schob den Kopf mit `--vv-oben` nach und
    rollte selbst nach — Seite und Logo zuckten. Ein erster Umbau (im Fluss,
    aber noch an der Tastaturgröße) nahm die großen Sprünge; flüssig wurde es
    erst, als sich beim Öffnen der Tastatur **nichts mehr ändert**: Die Zone
    stellt um, sobald ein Tippfeld den Fokus hat (auch den, den das Abrufen
    selbst setzt), Safari rollt allein, Kopf und Zone gehen mit dem Inhalt.
    Ein Fokus **in** der Zone (Tipp auf einen ihrer Knöpfe) ändert nichts —
    sonst spränge sie unter dem Finger weg. Zurück an den unteren Rand geht
    sie nach einem Schritt (Phase, Karte), nicht während des Tippens; beim
    Rechenweg bleibt sie im Fluss. **Nie auf `visualViewport` hin etwas
    verschieben oder rollen.**
189. **Weitermachen je Stapel** (`weitermachenFeld` in `core/weitermachen.js`,
    `Weitermachen` in `ui/Startseite.jsx`, 15.12.2026, Wunsch des Nutzers):
    „Zuletzt gelernt“ und „Weitermachen“ (Regel 186) sind eins. Oben die
    Stapel als Reiter, darunter die Stelle des gewählten: Karteikarten von
    heute an ihrer Karte (Vorschau, verbucht nichts), Abrufen mit der zuletzt
    gefragten Karte — **nur die Frage**, in ihrer Richtung, ein Tipp führt
    über den gemerkten Weg zurück, wo das Abrufen die Runde fortsetzt —,
    sonst der Stapel ab der zuletzt gesehenen Karte; jeweils mit Abschnitt.
    Gemerkt in `kk:zuletztStapel` (`stapelStelle` in `ui/zuletzt.js`:
    `modus`, `karteId`, `richtung`, `weg`); ein bloßes Öffnen behält die
    Stelle.

190. **Flow-Recherche** (`core/flow.js`, 15.12.2026, vom Nutzer alle
    beschlossen; Notiz `notizen/Analysen/2026-12-15 Flow-Recherche.md`). Die
    Mühe beim Erinnern bleibt, die beim Bedienen geht. Vier neue Maßnahmen mit
    Schalter und Stichtag in `MASSNAHMEN`:
    - **f1 Ein Tipp**: Mit M2 stehen beim Tippen gleich Sicher / Unsicher /
      Keine Ahnung in der Knopfzone (`einTipp`); die Wahl schließt ab und
      deckt auf. Enter geht weiter über die Einschätzung als eigenen Schritt
      (dort „Weiterschreiben“). Nicht beim Rechenweg, nicht bei Wiedervorlagen.
      Der Lernsnack behält seinen Schritt (feste Höhen, Regel 83).
    - **f5 Leicht, schwer, leicht** (`sanfterRahmen`): unter den gezogenen
      Karten die mit der höchsten Behaltenswahrscheinlichkeit zuletzt, die
      zweithöchste zuerst. Nur Reihenfolge, nur in `baueSitzung`-Runden (nicht
      Endspurt, Brücke, ganzer Stapel); Wiedervorlagen können danach kommen.
    - **f7 Rückstau**: Hat ein Fach ≥ `RUECKSTAU_AB` (20) Abfragen, die seit
      einem früheren Lerntag fällig sind, bekommt es keine neuen Karten
      (`rueckstauPause` in `PLAN_VORGABEN`, gesetzt im Datenspeicher, also in
      jeder Zählung gleich). Dann steht vorn die **Tagesportion**
      (`einstellungen.tagesportion`, Vorgabe 40, `portionHeute`) statt der
      ganzen Menge: `offen.heute` (Reiter, Seitenleiste, Flamme, Startseite
      mit „von N offen“), `offen.gesamt` bleibt die echte Zahl. Passt alles
      in die Portion, gibt es keine. Eine Runde über alle Fächer nimmt
      höchstens den Rest der Portion; Fachkacheln zeigen weiter ihr Fach.
    - **f8 Innehalten**: „Nochmal“ nach „Sicher“ verbucht erst nach
      „Weiter“ (1,5 s gesperrt, Enter); bis dahin steht die Lösung allein,
      groß und rot umrandet. Erst dann verbucht — so bleibt nach Neuladen
      nichts halb gebucht; die Antwortzeit gilt bis zum Tipp auf „Nochmal“.
    Ohne Schalter, weil reine Oberfläche: **Frage zuerst** — das Abrufen
    beginnt sofort mit der gemerkten Größe (`abrufGroesse`), geändert im
    „···“ (vor der ersten Antwort sofort, danach ab der nächsten Runde);
    **Für heute fertig** — ist nichts mehr fällig oder die Portion geschafft,
    endet die Runde mit „Fertig“ (Enter, zur Startseite), „Noch eine Runde“
    und das Weitermachen stehen kleiner darunter, dazu „morgen etwa N“;
    **Fazit in Tagen** (`rundenFazit`, `fazitInWorten`) am Ende jeder Runde;
    **Vorsprung** — was im Lernsnack schon beantwortet ist (`vorsprung` in
    der Übergabe und im Rundenschnappschuss), zählt im großen Abrufen als
    geschafft, die Runde ist um so viel kürzer. `test/flow.test.js`.

191. **Die Stufen** (DESIGN.md, `test/stufen.test.js`, 15.12.2026, Wunsch des
    Nutzers: ruhiger, einheitlicher, erkennbar Anchor). Schrift 7 Stufen aus
    `--schriftgroesse` (`--s-1` … `--s-7`, nie unter 12 px, Felder
    `max(16px, …)`), Rundung 4 aus `--rund` (`--r-1` … `--r-4`), Abstände
    `--a-1` … `--a-6` × `--dichte`, zwei Schatten (`--schatten-kachel`,
    `--schatten-fenster`, `--schatten` gibt es nicht mehr), drei Dauern aus
    `--wechsel`. Angelegt an `:root, [data-design]`, damit die Vorschau
    unter „Aussehen“ mit ihren eigenen Werten rechnet. Dadurch wirken Größe,
    Dichte und „Ruhig“ jetzt überall: „Eng“ (Anchor grün) ist enger, „Groß“
    größer als vorher. Im JSX dasselbe als Zeichenkette
    (`style={{ gap: "var(--a-2)" }}`); eine begründete Ausnahme trägt
    `/* Ausnahme … */` direkt hinter dem style. Im Modus-Kopf am Telefon
    kürzt sich der Name, statt umzubrechen. Sicherung davor: Tag
    `sicherung-2026-12-15-vor-design-aufraeumen`.

192. **Startseite ordnen** (Design Phase 2, 15.12.2026, vom Nutzer so
    entschieden; Notiz `notizen/Ideen/2026-12-15 Startseite ordnen – Vorschlag.md`).
    Ziel, Lernsnack bzw. Karteikarten, Heute, Nachprüfung (schmal),
    offene Runde, Umzugshinweis, Weitermachen, zuletzt gelernte Fächer und
    zuletzt erstellte Stapel (`zuletztGelernteFaecher`,
    `zuletztErstellteStapel` in `core/vorschlaege.js`, nur Wege, seit dem
    16.12.2026), dann Nächste Prüfungen,
    anstehende Karten, Chemie, Vorschläge. Die Klappe „Mehr“ gab es einen
    Tag lang; seit dem 16.12.2026 ist sie wieder weg (Nutzer: lieber
    scrollen als aufklappen). Die Fächerkacheln stehen nur noch auf der Seite Fächer, das
    Wochenbild (`ui/Wochenbild.jsx`) unter Fortschritt, „Schnell“ ist
    entfallen — alle Wege stehen in der Seitenleiste. Neues auf der
    Startseite gehört im Zweifel nach unten.
    Die Karten-Vorschau (`.vorschau-flaeche`) steht in einem Rahmen, damit
    der Anschnitt der Nachbarkarten gewollt aussieht (16.12.2026).

193. **Die Stelle im Stapel gilt 30 Lerntage** (`standGilt`,
    `STAND_GILT_TAGE` in `core/weitermachen.js`, 16.12.2026, Nutzer: am
    nächsten Tag stand wieder Karte 1). Karteikarten je Stapel und die Zeile
    „Weitermachen“ nehmen den Stand, solange er nicht älter ist; ein Stand
    aus der Zukunft gilt nicht. Die Runde im Abrufen (`kk:abrufRunde`) und
    der Lernsnack bleiben je Lerntag — dort hängt die Runde am Plan des Tages.
194. **Tastenkürzel zum Erstellen** (`App.jsx`, 16.12.2026, wie bei Quizlet):
    Alt+N legt einen leeren Stapel an und öffnet den Editor (auf einer
    Fachseite gleich mit Fach), Alt+E öffnet das Erstellen-Blatt. Über
    `useTastatur` mit `auchBeimTippen` (die Startseite setzt den Fokus selbst
    in den Lernsnack), nie in Dialogen; geprüft wird
    `e.code` (`KeyN`), weil Alt am Mac ein anderes Zeichen liefert. Im
    Editor stehen beide in „Tastenkürzel“.
195. **Fehlerliste je Stapel** (`fehlerlisteStapel`, `mehrmalsFalsch` in
    `core/wiedervorlage.js`, 16.12.2026, Wunsch des Nutzers): Karten, deren
    letzte Karteikarten-Antwort (`modus: "karten"`) in den letzten 60 Tagen
    „Noch üben“ war — gelesen aus `reviews`, also ohne eigene Ablage und mit
    abgeglichen; zurückgenommene Antworten zählen nicht. Im „···“ der
    Karteikarten („Fehlerliste üben“) und am Rundenende, dort zusätzlich die
    in der Runde mindestens zweimal falschen, auch wenn zuletzt gewusst.
    Alles Übung.
196. **Härtetest** (`core/haerte.js`, `/fragen/haerte`, Seitenleiste,
    16.12.2026, Wunsch des Nutzers: „Hardcore-Modus“): eine Spielart des
    Fragemodus mit drei Schaltern — Zeitdruck (Uhr je Frage aus der Länge der
    Antwort, `haerteZeit`; läuft sie ab, wird aufgedeckt, ein leeres Feld ist
    falsch), nur Schwaches (`istSchwach`: zwei Rückfälle oder Behaltens-
    wahrscheinlichkeit unter 0,85, nie Ungesehenes), nur die nächste Klausur
    je Fach (`klausurStapel`). `baueFragen({ nurSchwach, nurStapel })`.
    Übung, keine Termine (Regel 7): gewählt werden Art und Umfang.
197. **Stapel zusammenführen** (`stapelZusammenfuehren` in `bestand.js`,
    `zusammenfuehrenPlan` in `core/abschnitte.js`, Stapelansicht → „Andere
    Stapel hierher holen …“, 16.12.2026): Karten ziehen mit Kennung und
    Lernstand um (Regel 36), Zustände ziehen nach (Regel 35), jede Quelle wird
    ein Abschnitt („Quelle · Abschnitt“ für deren eigene), die leeren Quellen
    gehen als Grabstein in den Papierkorb — alles in einem Zug (Regel 41).
198. **Diagramm beschriften** (`diagrammKarten`, `lesereihenfolge` in
    `core/masken.js`, `ui/Diagramm.jsx`, Editor → „···“, 16.12.2026):
    Bild, Rechtecke (der Maskieren-Dialog), je Rechteck ein Begriff → je
    Begriff eine gewöhnliche Karte „Was steht bei N?“ mit demselben Bild und
    **allen** Masken in Lesereihenfolge (die Nummern zeichnet `Bild`). Die
    Karte trägt `diagramm: { maske, nummer }`; im Abrufen bekommt sie keine
    Felder über den Masken (Regel 168), getippt wird ins normale Feld.
199. **Lernen nach der Flow-Recherche** (16.12.2026): Wer schon begonnen hat,
    landet gleich bei der ersten Frage, die Optionen stehen hinter dem
    Zahnrad im Kopf (Nr. 3); `rundeBauen` stellt eine schon bekannte Karte
    ans Ende der Runde (Nr. 5, leichteres Ende).
200. **Stapeldateien ohne Nebeninformationen** (Skill `anchor-stapel`,
    16.12.2026, Wunsch des Nutzers): keine Herkunft, Seitenzahlen, Klammer-
    zusätze oder Beispiele, nach denen niemand fragt. Was gelernt werden
    soll, ist eine eigene Karte.

201. **Erscheinungsbild „Tiefe“ und Rangordnung** (17.12.2026, Auftrag des
    Nutzers; Plan `notizen/Analysen/2026-12-17 Tiefe – Plan.md`, Sicherung:
    Tag `sicherung-2026-12-17-vor-tiefe`, nur lokal). „Tiefe“ steht als
    erstes Bild in `PALETTEN`, Vorgabe bleibt Anchor grün. Es trägt
    `farbsatz: "tiefe"` (`FARBSAETZE` in `core/gestaltung.js`): je Stufe
    hell/dunkel/tief eigene Werte für Grund, Fläche, Gehoben, Text,
    Nebentext, Akzent, Text auf Akzent, Sitzt, Fehler. Alte und eigene
    Bilder haben kein `farbsatz` und laufen unverändert; ein eigener Akzent
    oder eine Grundfarbe überdecken den Satz. Schriften Schibsted Grotesk
    und Literata liegen im Bau (`@fontsource-variable/…`, OFL, nur woff2,
    `ui/schriften.css`, im Vorrat des Dienst-Arbeiters) und stehen in
    `SCHRIFTEN` (`mitgeliefert`). `test/tiefe.test.js` prüft die Kontraste.
    Rangordnung für alle Bilder: Überschriften in der Bedienschrift (vorher
    Kartenschrift — daher wechselte die Schrift der Titel je nach Bild),
    Akzent nicht mehr als Rahmen, Listen als Zeilen mit Trennlinie, der
    aktive Reiter überall gleich (neutral), „Abrufen“ größer statt gefärbt,
    ein Punkt statt „99+“. **Der runde +-Knopf ist entfallen** (Regel 107
    gilt nicht mehr): Erstellen steht oben rechts auf Fächer und Fachseite
    (`erstellenOeffnen` aus `App.jsx`), Alt+E bleibt. **Die Modi haben keine
    Logo-Leiste mehr** (Regel 81 geändert): Kreuz, feiner Balken, Zähler,
    „···“. Die Einschätzung ist neutral, ihre Farbe zeigt sich erst beim
    Tippen. Startseite: Datum, Lernsnack, Zahlenzeile, Weitermachen als
    Liste, höchstens ein Vorschlag, Abi-Ziel als Zeile (`ZielZeile`).
    Umgezogen (`ui/Nebenbei.jsx`): Nächste Prüfungen, zuletzt gelernte
    Fächer, anstehende Karten, Reaktionsgleichung → Fächer; zuletzt erstellt
    → Stapel; Vorschläge → Fortschritt.

202. **Tiefenprofil, Fächer und Stapel** (17.12.2026, Schritt 3 des Auftrags
    „Tiefe“; Notiz `notizen/Aufgaben/2026-12-17 Tiefe – Schritt 3.md`).
    `core/tiefenprofil.js` rechnet, `ui/Tiefenprofil.jsx` zeichnet: Tiefe =
    log(1+Stabilität)/log(1+365), fällig an der Wasserlinie, ungesehen als
    Ring darüber, gesperrte gar nicht; über 160 gesehenen Punkten acht
    Schichten. Klein (`TiefenStreifen`) nur drei Schichten: fällig, im
    Aufbau (< 30 Tage), gefestigt. Daneben steht immer `ProfilZeile` als
    Klartext. Sinken und Steigen (≈ 450 ms) ist die einzige inszenierte
    Bewegung. `test/tiefenprofil.test.js` mit 6, 40 und 700 Karten.
    Fächer, Fachseite und Stapelübersicht sind Listen aus Zeilen
    (`listenzeile`), nicht Kacheln. Fächer: „Alles abrufen“ oben als einzige
    gefüllte Taste, Abrufen je Fach als neutrale Symboltaste, leere Fächer
    am Ende, Fach hinzufügen, Kalender und Zuordnen im „···“, die Tageslage
    als „Ausblick“ unter der Liste. Stapel: Profil statt Fortschrittskasten,
    Übungen nach Wirkung (`modiNachWirkung` in `modes/modi.js`: Schreiben,
    Test, Thema, Aufgaben; dann „Weitere Übungen“), Karten nur mit Frage
    und Antwort — Bearbeiten, Markieren, Vorlesen, Abhaken und Löschen per
    Tipp auf die Karte; gelöscht wird ohne Rückfrage, zehn Sekunden
    widerrufbar (`wiederherstellen`), danach liegt die Karte im Papierkorb.
    **`tabular-nums` nur in Spalten**: Schibsted Grotesk gibt dann auch dem
    Komma Ziffernbreite („3 fällig , 8 neu“). `--gelb` hat im hellen Design
    einen dunkleren Wert (#8a5d00), sonst war „fällig“ auf Weiß unlesbar.

203. **Punkte und Menü „Mehr“** (17.12.2026, Schritt 4 des Auftrags „Tiefe“;
    Notiz `notizen/Aufgaben/2026-12-17 Tiefe – Schritt 4.md`). Punkte: oben
    eine große Zahl (hochgerechnet, sonst erreicht) mit Balken, Zielmarke und
    einem Satz (`AbiZiel` in `ui/Ziele.jsx`); darunter die vier Halbjahre als
    **eine** Reihe, die zugleich wählt (Schnitt und Ziel je Halbjahr); der
    Schnitt über alles als Satz statt zweier Kacheln; Fächer als Zeilen mit
    rechtsbündigen Punkten (der Balken je Fach ist entfallen, die Zahl sagt
    dasselbe). Probe-Modus steht im „···“, sein Kopf ist getönt und heißt
    „Probe“. Auswahlknöpfe tragen `gewaehlt` (Rand), nicht `voll`. Die
    Seitenleiste (am Telefon „Mehr“) hat drei Gruppen: Üben (Abrufen,
    Erklären, Fragen, Härtetest, Prüfungen), Auswerten (Punkte, Fehlerheft,
    Kalibrierung, Fortschritt, Flamme), Verwalten (Fächer, Stapel mit
    Ordnerbaum, Papierkorb, Einstellungen); Suche oben, Cloud unten.
    Fehlerheft zählt dort leise statt mit roter Marke.

204. **Rest und PC** (17.12.2026, Schritt 5 des Auftrags „Tiefe“; Abschluss
    in `notizen/Analysen/2026-12-17 Tiefe – Fazit.md`, Regeln in DESIGN.md
    unter „Rangordnung“). Am Rechner höchstens 720 px Lesebreite
    (`--lesebreite`); ab 1200 px mit feinem Zeiger Liste und Detail
    nebeneinander für `/fach/…` und `/stapel/…` (`ListeUndDetail`,
    `useZweiSpalten` in `ui/bedienung.js`), das Gewählte ist in der Liste
    hinterlegt. Karteikarten: Abfragerichtung, „Nur Markierte“ und die Hilfe
    stehen im „···“ (`ModusLeiste` dort entfallen); Selbstlauf-Tempo mit
    `gewaehlt`. Abrufen: Die Herkunft der Frage bleibt vor dem Aufdecken
    leer statt eines Satzes. Lange Titel: `titelKlasse`. Symbol `leer` hält
    in Menüs den Platz eines Hakens frei (`Symbol` nimmt dafür `in PFADE`
    statt `||`). Geprüft: 360 px in Tiefe, Groß und Papier, je mit und ohne
    „Minimal“, langer Fachname; Schriften laden ohne Netz.

205. **Alte Fassung zum Vergleich** (`/alt/`, `ui/Fassung.jsx`,
    `werkzeug/alte-fassung.sh`, 17.12.2026, Wunsch des Nutzers: alt und neu
    direkt vergleichen und sich nach und nach festlegen). Beim Veröffentlichen
    wird zusätzlich der Stand vor „Tiefe“ (`6fb0e68`) nach `dist/alt` gebaut,
    mit dem kleinen Flicken `werkzeug/alte-fassung.patch`: eigener Cache
    `anchor-alt-*`, Push abgeschaltet, „Anchor alt“ im Kopf, Rückweg in den
    Einstellungen, kein falsches Update-Banner beim ersten Besuch. Dieselbe
    Adresse heißt dieselbe Datenbank — beide sehen dieselben Daten und
    Einstellungen. Der Dienst-Arbeiter der neuen Fassung lässt `alt/` und
    `anchor-alt-*` in Ruhe. Gewechselt wird unter Einstellungen → Aussehen →
    Fassung, der `#`-Weg bleibt. **Der Flicken wird nie erweitert**; was der
    Nutzer aus der alten Fassung behalten will, kommt in die neue. Ist die
    Wahl getroffen, fallen Patch, Skript, Schritt im Ablauf und `Fassung.jsx`
    weg. Liste: `notizen/Ideen/2026-12-17 Alt und neu vergleichen.md`.

206. **Schriftlich zu mündlich für alle Fächer** (`notenVerhaeltnis` in den
    Einstellungen, `mitVerhaeltnis`/`hatEigeneGewichte` in `core/noten.js`,
    17.12.2026, Wunsch des Nutzers). Anteil schriftlich in Prozent, `null` =
    alle Arten gleich (wie vorher); praktisch zählt wie mündlich. Gewählt
    unten auf der Punkte-Seite (1 : 1, 60 : 40, 2 : 1, 70 : 30, 3 : 1 oder
    frei). Der Datenspeicher (`store.jsx`) gibt `notenfaecher` schon
    umgerechnet heraus, geschrieben wird der gespeicherte Stand. Ein Fach mit
    eigenen Gewichten (`artGewichtEigen`, ohne Vermerk: nicht alle gleich)
    behält sie; „Wie alle Fächer“ im Fach nimmt sie weg.
    Im Fach steht dieselbe Wahl (Wie alle Fächer, die fünf Verhältnisse,
    Prozent; `verhaeltnisAus` liest sie aus den Gewichten zurück), die drei
    Gewichte je Art unter „Genauer, je Art“ (`<details>`).

207. **Bausteine** (DESIGN.md „Bausteine“, 17.12.2026, Auftrag des Nutzers:
    ruhiger, einheitlicher; Sicherung: Tag `sicherung-2026-12-17-vor-bausteine`,
    nur lokal). `Flaeche`, `Liste`/`Zeile`, `Pillen` in `ui/basis.jsx`, eine
    Balkenhöhe `--balken`. Neue Listen nur noch mit `Zeile`; eine graue Zeile
    je Eintrag, Erklärungen hinter „?“.

208. **Startseite nach den Bausteinen** (17.12.2026, ersetzt die Reihenfolge
    aus 192/201): `ZielFlaeche` (Abi und laufendes Halbjahr, Stand und
    Hochrechnung, ohne Rot/Verschenktes), Datum und Begrüßung, Lernsnack
    „Heute 5 Karten“ (Gesamtzahl auf Tipp), Zeile Minuten · Abrufe · Tage in
    Folge (Flamme, Tipp → Fortschritt), „Weitermachen“: aktuelle Karte des
    zuletzt gelernten Stapels als Fläche (nur die Frage, „Karte 7 von 40“),
    darunter die übrigen als Liste. **„Im Kopf“ im Lernsnack**: Mit M2 stehen
    vor dem Tippen gleich Sicher/Unsicher/Keine Ahnung (neutral) — die Wahl
    deckt auf und wird als Antwort ohne Eingabe verbucht (Regel 45, wie f1).
    „Lieber tippen“ öffnet das Feld und gilt je Gerät
    (`useMerker("snackLieberTippen")`). Ablauf und Daten unverändert.

209. **Stapelseite nach den Bausteinen** (17.12.2026): Titel, Lernsnack
    „Abrufen · 5 Karten“, Liste „Üben“ mit Karteikarten, Lernen, Schreiben
    und der Zeile „Alle Modi“ (klappt die übrigen auf: `VORN`/`WEITERE` in
    `modes/modi.js`, keiner fällt weg), dann das Tiefenprofil, dann die
    Karten mit genau einer grauen Zeile (die Antwort, endet mit „…“).

210. **Fächer und Punkte nach den Bausteinen** (17.12.2026). Fächer: je
    Zeile Punkt, Name, „n fällig“, Blitz; Fächer ohne Karten als Liste
    „Noch ohne Karten“, der Ausblick als Liste. Neue Karten, Tiefenprofil,
    Pensum, Kalibrierung und das Menü (Einstellungen, Fach löschen) stehen
    im Fach (`FachSeite`). Punkte: Abi-Ziel, Halbjahre, gleich darunter die
    Fächer; „nicht mehr erreichbar“ einmal über der Liste (`Bedarf` zeigt es
    nicht mehr je Zeile), Halbjahresschnitt und Schnitt über alles unter der
    Liste, Gewichtung und Anzeige im „···“ („Gewichtung und Anzeige …“).

211. **Abrufen nach den Bausteinen** (17.12.2026). Das × im Modus verlässt
    ohne Nachfrage (die Runde bleibt offen); erst das × der Rundenleiste
    fragt „Wirklich beenden?“. Fach und Stapel stehen über der Frage nur,
    wo der Kopf sie nicht schon nennt. Mit Kernpunkten zeigt der
    Lösungskasten die Punkte selbst. **Notiz zum falschen Schritt**
    (`core/schrittnotiz.js`): im Rechenweg unter dem ersten falschen
    Schritt ein freiwilliges Feld „Was habe ich falsch gedacht?“,
    gespeichert beim Verlassen des Felds in `kk:schrittNotizen` (nur im
    Gerät, je `<karte>:<richtung>`, höchstens 300, kein Datenbankfeld),
    gezeigt erst nach der nächsten Antwort auf dieselbe Karte.

212. **Kleine Fehler nach den Bausteinen** (17.12.2026). **Mehrere Runden**
    (`kk:abrufRunden`, Liste, neueste vorn, höchstens drei; `rundenEinfuegen`,
    `rundenOhne`, `rundeAusListe` in `core/runde.js`): Eine neue Runde
    überschrieb vorher den einzigen Platz, war sie fertig, löschte sie ihn —
    eine Runde mit 95 Karten war nach einer 5er-Runde weg. Die Leiste zeigt
    die jüngste gültige, das Abrufen setzt die jüngste seines Orts fort; der
    alte Platz `kk:abrufRunde` wird beim Lesen übernommen. Achse der
    Lernzeit: so viele Beschriftungen, wie nach Zeichen nebeneinander passen.
    „Die letzten drei Monate“: Stufen derselben Farbe (`--ton-blau` über dem
    Grund), volle Tage am kräftigsten, Legende als Skala „weniger … mehr“.

213. **Startseite wieder zum Scrollen** (17.12.2026 abends, Wunsch des
    Nutzers: „wie bei der alten Fassung, länger nach unten scrollen“). Unter
    Weitermachen und Nachprüfung steht `StartNebenbei` (`ui/Nebenbei.jsx`):
    zuletzt gelernte Fächer, Reaktionsgleichung des Tages,
    nächste Prüfungen, alle Vorschläge. Auf
    „Fächer“ stehen sie nicht mehr (Regel 201 insoweit aufgehoben); die
    zuletzt erstellten Stapel bleiben auf „Stapel“.

214. **Wünsche vom 19.12.2026** (Nutzer mit Bildschirmfotos; Notiz
    `notizen/Aufgaben/2026-12-19 Wünsche Startseite und Abrufen.md`).
    - **Herkunft** (`stapelHerkunft` in `core/fachordner.js`, `ui/Herkunft.jsx`,
      `test/herkunft.test.js`): Fach › Fachordner bzw. allgemeine Ordner als
      Weg. Steht über dem Stapeltitel und in „Weitermachen“ (der Punkt führt
      ins Fach); der Zurück-Pfeil ohne Verlauf führt in die nächste Stufe.
      Verweise in einer Zeile: `Zeile geschachtelt` (dann kein `<button>`).
    - **Fokus am PC** (`ListeUndDetail` in `App.jsx`, `fokusAnsicht`, Taste F):
      Liste und Seitenleiste weg (`html.fokus-an`).
    - **Neu-Knopf am PC** oben in der Seitenleiste (Akzent, Menü Stapel,
      Ordner, Erstellen-Blatt); am Telefon die kleinen Knöpfe wie bisher.
    - **Fragen und Härtetest sind ein Eintrag** („Fragen“, Schalter auf der
      Seite; `/fragen/haerte` besteht weiter). Die Flammenzeile in der
      Seitenleiste ist entfallen.
    - **Sinnbilder**: `sprechblase` (Fragen), `klemmbrett` (Prüfungen),
      `waage` (Kalibrierung). Töne neu abgestimmt (gleich hell, gedämpft);
      unter „Verwalten“ sind Fächer und Stapel grau (Regel 68 insoweit).
    - **Keine Karteikarten-Wahl** mehr für Startseite und Stapel (die
      Schlüssel `startseiteModus`/`stapelOben` wirken nicht mehr); kein 2 × 2
      (eine gespeicherte Wahl `raster` gilt als nebeneinander).
    - **Abrufen**: Bewertungen nur Name und Abstand (`NOTEN_SINN` als
      `title`). Ziffern 1–4 über `code` (`Digit1`…, Ziffernblock), ohne Fokus
      im Feld direkt, beim Schreiben mit Alt; vorher rief 1–3 beim Ein-Tipp
      (f1) die Bewertung. Tastenhinweise als `kbd.ziffer` leise in der Ecke,
      nur breit und mit feinem Zeiger.
    - **Lernsnack**: „Lieber tippen“ gilt nur für die eine Karte — vorher
      blieb es je Gerät gemerkt, und am PC kam nie wieder die Einschätzung.
    - **Reaktionsgleichung** als `Flaeche` mit `Pillen`, ohne zweiten Titel.
    - **Beispielreste** (`ui/BeispielRest.jsx`): Wer Beispielfach oder
      -ordner löscht, behält dessen Stapel (Regel 51); unter Fortschritt und
      Alle Stapel steht dann „Hier liegen noch Beispieldaten · Entfernen“.
    - **Leerer Stapel** (`istLeererStapel` in `core/model.js`): Verlässt man
      den Editor eines unbenannten, leeren Stapels, fragt die App, ob er weg
      soll (Papierkorb).
    - **Eigene Stimme**: Das Klangelement wird vorab geladen und im Tipp
      gespielt (vorher `play()` nach einem `await`, das Safari nicht mehr dem
      Tipp zuschreibt); zweiter Tipp hält an; unspielbares Format → Meldung.
      Während der Aufnahme Akzent statt Rot, nur das Mikrofon rot.
    - **Erscheinungsbild „Anchor“** (nach „Anchor grün“, Farbsatz `anker`):
      Logo-Grün auf kühlem Nachtblau, Schibsted Grotesk und Literata,
      „fällig“ in eigenem Gold (`faellig` im Farbsatz, sonst der Akzent).

215. **Abgleich je Feld, mit Ausgang** (22.12.2026, `core/abgleichlauf.js`,
    `feldzeit.js`, `abgleich.js`; ersetzt den jüngeren Satz als Ganzes, 42).
    Jede Änderung trägt je Feld ihre Zeit (`feldzeit`); beim Zusammenführen
    gewinnt je Feld die jüngere, bei Gleichstand überall dieselbe. Passt
    `feldzeit.stand` nicht zu `updatedAt` (alte Fassung schrieb), gilt
    `updatedAt` für alle Felder. „Hier gelöscht, dort danach bearbeitet“ lebt.
    Was hinausmuss, steht im `ausgang`: vermerkt **im selben Zug** wie die
    Änderung, abgehakt erst nach Annahme durch den Server — nie wieder aus
    der Geräteuhr geschlossen. Alle vier Wochen vergleicht eine Inventur
    beide Seiten. Was unterliegt, liegt 90 Tage in `ueberholt`.
    Neue Felder brauchen nichts; Felder, die nur zusammen Sinn ergeben,
    gehören in eine Gruppe (`feldzeit.js`). Jede Änderung am Abgleich muss
    `test/zweigeraete.test.js` bestehen, auch mit anderen `SAATEN`.
216. **Der Lernstand folgt aus den Antworten** (`core/lernstand.js`): `spur`
    zählt, aus wie vielen und welchen Antworten er entstand. Passt sie nach
    dem Abgleich nicht, wird er aus `reviews` nachgerechnet; FSRS streut mit
    fester Saat, also kommt überall dasselbe heraus.
217. **Stellen und Runden wandern mit** (`core/stellen.js`, `ui/stellen.js`;
    ändert 93, 121, 193, 212): zuerst sofort in `localStorage`, nach zwei
    Sekunden Ruhe in die Ablage `stellen`. Es gilt der jüngere Stand **als
    Ganzes**. Wer nur öffnet, schreibt nichts (`gleicheStelle`), sonst
    verdrängte er den Stand vom anderen Gerät. Die Karteikarten passen ihre
    Folge an neue und fehlende Karten an (`core/karteikartenstand.js`), statt
    neu zu beginnen, und gelten ein Jahr. Offene Runden gelten 30 Lerntage;
    fortgesetzt wird nur am selben (`rundeGilt`), später kommt erst die
    offene Karte (`offeneKarte`), dann der heutige Plan (`rundeOffen`).
218. **Nichts über `fetch("data:…")`** — die Sicherheitsregel (153) sperrt es,
    und beim Wiederherstellen fehlten still alle Bilder. Stattdessen
    `blobAusDatenUrl`. Aus demselben Grund liefert Anchor das Programm der
    Texterkennung selbst aus (`texterkennung` in `vite.config.js`, Ordner
    `ocr/`, nicht im Vorrat). Neues immer an der **gebauten** App prüfen, der
    Entwicklungsserver kennt die Regel nicht.

Aus der Verbesserungsliste vom 16.12.2026 **nicht** gebaut: der Meteor-Modus
(vom Nutzer gestrichen), Bibliothek, Entwicklermodus, Rechtschreib-Modus
(„noch nicht“). Die Konto-Einsicht für den Verwalter liegt nur als Entwurf in
`notizen/Ideen/2026-12-16 Konto-Einsicht – Entwurf.md` — ungeprüft, mit
Einwilligung der Eingeladenen als Bedingung.

## Notizen (`notizen/`)

Was im Chat erarbeitet wird — Analysen, Skripte, Ideen —, liegt als
Markdown unter `notizen/` (Analysen, Skripte, Ideen, Aufgaben), damit es in
den Vault übernommen werden kann. Persönliche Daten (Sicherungsdateien,
Kartenzahlen einzelner Fächer) gehören nicht hinein: Das Projekt ist
öffentlich.

## Stapel aus Lernmaterial (im Chat)

Der Nutzer schickt ein Arbeitsblatt (PDF, Foto) und nennt die Aufgaben, die
er als Karten will. Daraus wird eine **Stapeldatei** (`src/core/stapeldatei.js`,
Format im Kopfkommentar), die er über „Stapeldatei einlesen“ (Fachseite oder
Menü von „Alle Stapel“) einliest.

- **Er wählt die Aufgaben, nicht Claude.** Selbst Aussuchen ist Teil des Lernens.
- Aber: Das ganze Blatt durchsehen. Fehlt ein **Aufgabentyp** in seiner Auswahl,
  nicht stillschweigend ergänzen, sondern darauf hinweisen und nachfragen.
- Rechenwege als `mehrschritt` mit sinnvollen Zwischenschritten, Formeln in
  `$…$` (KaTeX), Merkstoff als `cloze`. Hinweise nur, wo sie beim Abrufen helfen.
- Dateien nach `Stapeldateien/` (nicht im Git) schreiben; vorher mit
  `node werkzeug/stapeldatei-pruefen.mjs` prüfen (Regel 180).
- Das Ganze steht als Skill in `.claude/skills/anchor-stapel/` (Format,
  Kartenarten, Beispiele je Fach, Prüfer). Wer das Format ändert, ändert den
  Skill mit; `test/stapelpruefung.test.js` liest jedes Beispiel darin ein.

## Was ausdrücklich nicht gebaut wird

Kein offenes Chatfenster · kein „Lösung anzeigen" im Tutormodus · kein Multiple
Choice im Abrufweg · kein „Alle KI-Karten übernehmen" · kein Wiederlese- oder
Zusammenfassungsmodus · keine Notenvorhersage · keine Strähne für das Öffnen ·
keine Selbstauswahl der Wiederholung · keine Erklärvideos.

**Ausnahme, vom Nutzer entschieden (25. November 2026): Ziele und
Vorhersage bei den Punkten.** Ein Abi-Ziel (0–900) und Ziele je Halbjahr,
ein Balken, der sich füllt, die Hochrechnung und „was ab jetzt nötig ist“
(`abiStand`, `halbjahrBedarf`, `naechsteArbeit` in `core/noten.js`,
`ui/Ziele.jsx`, auch ganz oben auf der Startseite). Ausdrücklich ein grobes
Gerüst — alle Halbjahre gleich, Prüfungen mit dem Schnitt geschätzt — und so
beschriftet. Die Notenvorhersage *für Karten* bleibt ausgeschlossen.

**Ausnahme, vom Nutzer entschieden (28. Oktober 2026):** Innerhalb eines Fachs
lassen sich Ordner zum Abrufen auswählen (`abrufStapel` in
`core/fachordner.js`, Weg `/abrufen/<fach>/ordner/<id,id>`). Nachgefragt und
ausdrücklich gewollt. Die übrigen fälligen Karten bleiben fällig; „Abrufen“
ohne Auswahl nimmt weiter das ganze Fach.

**Zweite Ausnahme, vom Nutzer entschieden (19. November 2026)**, nach
Rückfrage mit der Folge im Wortlaut: (1) Für eine Sitzung lassen sich
einzelne Stapel eines Fachs wählen (Weg `/abrufen/<fach>/stapel/<id,id>`,
Dialog „Auswahl …“ auf der Fachseite). (2) Ein Stapel lässt sich im Abrufen
ruhen lassen (`ruht: { seit, tage }` am Stapel, `ruht()` in `core/model.js`):
Er fällt aus Plan, Sitzung, Endspurt und allen Zählungen
(`warteschlange.js`), der Lernstand bleibt, und nach `tage` erinnert eine
Mitteilung daran. Beim Zurückholen steht da, wie viel dann fällig ist
(`rueckkehrStand`). Einzelne Karten bleiben ausgeschlossen: dafür gibt es nur
„kommt nicht dran“. Keine weitere Auswahl ohne erneute Rückfrage.

**Dritte Ausnahme, vom Nutzer entschieden (1. Dezember 2026)**, nach
Rückfrage mit der Folge im Wortlaut: Ein **ganzer Stapel** lässt sich
abrufen, auch was noch nicht fällig ist (Stapelansicht, „Ganzen Stapel
abrufen“, Weg `/abrufen/<fach>/stapel/<id>/ganz`, `baueStapelGanz` in
`core/warteschlange.js`). Fälliges und Neues zählt normal, noch nicht
Fälliges **als Übung** (`vorgezogen`, flag `practice`) — so bleiben die
Termine und FSRS plant weiter richtig. Dazu an jeder Stapelkachel „gelernt“,
sobald keine Abfrage mehr ungesehen ist (`stapelStand().neu === 0`).

Erscheint eines davon unterwegs sinnvoll, ist das das Zeichen, dass die
Spezifikation gerade erodiert — dann Rückfrage, kein Alleingang.

## Offen

- Prüfungszeiten und Pflichtlektüren sind leer und werden nicht geraten.
- Die Abiturnote wird nicht gerechnet. Block I und Block II, Einbringungs-
  pflichten und doppelt gewichtete Kurse stehen in der Verordnung des
  Jahrgangs; `noten.js` liefert bewusst nur den Durchschnitt der erfassten
  Halbjahresleistungen und sagt in der Oberfläche, dass er das ist.


- FSRS-Parameteroptimierung ist gebaut (139); offen ist, Lernstände nach dem
  Übernehmen aus der Historie neu zu rechnen.
- Übungsmodi rechnen weiter mit dem alten Fächersystem (`progress`,
  `scheduler.js`), der Plan mit FSRS. Beides nebeneinander ist gewollt, aber
  auf Dauer eine Quelle von Missverständnissen; die Namen sind inzwischen
  getrennt (`uebungsStufe`, `uebungsAnteile`).

## Vorgehen

Ein Zweig je Phase, kleine Commits, keine Umbauten außerhalb der laufenden
Phase. Nach jeder Änderung `npm run lint` und `npm test`.
**Während des Umbaus (UMBAU.md, seit 22.12.2026) wird nur nach einem
ausdrücklichen Ja veröffentlicht**, je Bereich einzeln. Sonst gilt:
Fertige, geprüfte Änderungen gehen **ohne Rückfrage direkt auf main**
(Wunsch des Nutzers, 17.12.2026): erst `git fetch origin main` und prüfen,
dass nichts fehlt, dann auf main und den Arbeitszweig schieben und den
Ablauf „Veröffentlichen“ abwarten. Neue Logik im Kern
bekommt eine Prüfung. Keine Abhängigkeit ohne Nennung und Begründung.
