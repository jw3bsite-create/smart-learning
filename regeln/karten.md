# Karten: Arten, Editor, Bilder, Ton, Einlesen, Papierkorb

## Karteninhalt

- **(34)** Formeln stehen zwischen `$…$`, abgesetzte zwischen `$$…$$` (auch über mehrere
  Zeilen; eingefügte Listen rücken sie vor dem Zerlegen auf eine, `blockAufEineZeile`), und
  werden nur angezeigt, nie verglichen. Eine zu breite abgesetzte Formel wird kleiner
  gesetzt und erst dann geschoben: Auf Wischkarten geht waagrechtes Schieben nicht. Jeder
  Kartentext läuft durch `ui/Formel.jsx`; verglichen und vorgelesen wird der Klartext aus
  `core/formel.js`. Hoch- und Tiefzahlen sind bewusst Unicode. In Python-Skripten wird
  `\f` in `\frac` zum Seitenvorschub.
- **(166)** Zeilenumbrüche zeigt `Formel` in `.absaetze` (`white-space: pre-line`).
- **(163, 181)** Lückentext ist `{{…}}` auf der Vorderseite, auf jedem Einleseweg
  (`artBeimEinlesen`). Wiederholt die Rückseite nur die Lösungen, fällt sie weg. Listen
  zeigen Lücken als nummerierte Marken (`Vorderseite` in `Formel.jsx`). Der Knopf „Lücke“
  (`lueckeSetzen`) muss den Fokus halten, sonst geht die Markierung verloren.
- **(200)** Keine Nebeninformationen auf Karten: Was gelernt werden soll, ist eine eigene.
- **(222)** Eingelesenes wartet (`wartet`), bis es durchgesehen ist, auch aus Stapeldateien,
  Quizlet und eingefügtem Text; nur selbst Getipptes nicht. `core/neuekarten.js`,
  `ui/neuekarten/NeueKarten.jsx`, Wege `/neu` und `/stapel/<id>/neu`. Siehe abrufen.md, 222.

## Bearbeiten

- **(102)** Neue Kartenfelder über `ui/WachsFeld.jsx`, nie als bloßes `textarea`.
- **(103)** Eine Karte mitten hinein bekommt eine Zahl zwischen den Nachbarn
  (`einfuegeStelle`); neu gezählt wird erst, wenn kein Platz mehr ist, sonst überschrieben
  die neuen Zeitstempel Änderungen eines anderen Geräts. `order` ist nicht immer ganzzahlig.
- **(33)** Zeichen in ein Feld, das React steuert, nur über ein input-Ereignis
  (`ui/Zeichenleiste.jsx`): Wert über den Setter des Prototyps, dann `input` auslösen. Die
  Leiste fängt `mousedown`/`pointerdown` ab, sonst klappt am Telefon die Tastatur zu.
- **(37)** Der Formel-Editor (MathLive) lädt keine eigenen Schriften, er nutzt die von KaTeX
  (`fontsDirectory = null`). Seine Sonderbefehle übersetzt `editorZuKatex`.
- **(53)** Abschnitte sind keine Karten (`core/abschnitte.js`): Sie stehen am Stapel, die
  Karte trägt `abschnitt`. Nach jeder Änderung folgt `order` der Anzeige (`nachAnzeigeOrdnen`).
  In der Oberfläche heißen sie **Sektion**, im Code weiter Abschnitt. Mitten hinein legt
  `abschnittEinfuegen`: Die Karten darunter gehören ihr bis zur nächsten, nur sie bekommen einen
  Zeitstempel.
- **(130)** Eine Sektion wird allein gezogen; `kartenGliedern` ordnet `abschnitte` mit.
- **275** Fehlt der Vorderseite die Frage (`core/ohnefrage.js`), steht blass „Was genau sollst du
  dazu wissen?“ darunter, nie als Sperre. Im Zweifel nichts: Vokabeln, Formeln, Bilder, kurze
  Antworten und beidseitige Stapel sind ausgenommen, ein falscher Hinweis würde überlesen.
- **(106)** Bearbeiten springt zur Karte: `/stapel/<id>/bearbeiten/<karte>`.
- **(214)** Verlässt man einen unbenannten, leeren Stapel, fragt die App, ob er weg soll
  (`istLeererStapel`).
- **(197)** Zusammenführen: Karten ziehen mit Kennung und Lernstand um, jede Quelle wird ein
  Abschnitt, die leeren Quellen gehen in den Papierkorb, alles in einem Zug.
- **(261)** Was eine Karte in Text verwandelt und zurückliest (Rechenwege im Editor,
  Stapeldatei, Tabelle, Anki), darf nichts verlieren. Rechenwege tragen ihre Antwort in
  `schritte`: Wer nur `definition` ausgibt, verliert sie. Seiten tauschen lassen sich nur Karten
  mit zwei freien Seiten.

## Bilder und Masken

- **(140)** Bildmasken (`core/masken.js`) sind Daten an der Karte, in Anteilen 0 bis 1,
  geschlüsselt nach Bild. `Bild` in `basis.jsx` legt sie überall darüber, kein Modus muss
  davon wissen, also verrät auch keiner die Lösung. Nur mit `aufgedeckt` heben sie sich.
- **(161)** Das Bild nie verzerren (`--verh` aus `naturalWidth/-Height`), sonst liegen die
  Masken daneben. Vergrößert gibt es Zeichnen und Verschieben getrennt, ein Finger kann
  nicht beides.
- **(198)** Diagramm beschriften: je Begriff eine Karte mit demselben Bild und allen Masken in
  Lesereihenfolge (`diagrammKarten`), `diagramm: { maske, nummer }`.
- **(115)** Früher Verpixeltes bleibt samt Original (`termImageOriginal`,
  `defImageOriginal`). Wer Bilder zählt, nimmt `bilderDerKarte`, sonst räumt der Aufräumer
  das Original weg.
- **(232)** Kopien teilen sich Bilder. Ein Bild wird darum nie zusammen mit einer Karte
  gelöscht, sondern erst weggeräumt, wenn keine Karte es mehr braucht (`core/media.js`).

## Ton und Stimme

- **(26)** Aufnahmen tragen ihre Zuordnung in der Kennung (`ton_<karte>_<seite>`): Der
  Abgleich holt nur die Datei, keine Felder daneben. Aufgenommen wird erst bei offener
  Lösung. Beim Kopieren einer Karte müssen sie mitkopiert werden (36).
- **(165)** Der AudioContext entsteht im Tipp, sonst bleibt er am iPhone stumm; die Analyse
  hängt nicht am Ausgang. Die Uhr rechnet aus `Date.now()`.
- **(214)** Das Klangelement wird vorab geladen und im Tipp gespielt: Ein `play()` nach einem
  `await` rechnet Safari nicht mehr dem Tipp zu.
- **(74)** Vorlesestimme nach Güte, dann Gegend, dann männlich (`core/speech.js`); eigene Wahl
  je Gerät. Edges natürliche Stimmen brauchen Netz, sonst liest die beste lokale.

## Einlesen

Alles Eingelesene gilt als feindlich. Es wird nie ausgeführt und geht durch Grenzen und
Türsteher (daten.md, 219).

- **(223)** Obergrenzen in `core/grenzen.js` (Datei 50 MB, Sicherung 400 MB, entpackt 100 MB,
  5000 Karten, 20.000 Zeichen je Feld). `ZuGross` trägt einen Satz, der so in der Oberfläche
  stehen darf. XML und HTML zerlegt `core/auszeichnung.js` in einem Durchgang; keine
  Suchmuster der Art `<a>.*?</a>`, sie werden bei gebauten Dateien quadratisch langsam.
- **(233)** Der Stapel entsteht erst beim Anlegen der Karten. Nummern am Zeilenanfang fallen
  nur weg, wenn sie durchgehend zählen. Trennzeichen werden erraten, „Anders lesen“ ändert sie.
- **(30)** Die Leerzeile darf nur mitraten, wenn es eine gibt, sonst wird die ganze Liste eine
  Karte. Bei Komma tritt das vollwertige CSV-Lesen als eigene Lesart an.
- **(F5, F6)** Texterkennung: die Lage der Wörter zerlegen, nicht den Text. Vorlagen ohne
  Verlust zerlegen (`hartTeilen` in `generator.js`).
- **(113)** Tabellen (`tabelleLesen` in `core/stapeldatei.js`): Spalte Thema oder Abschnitt
  ergibt Abschnitte, ein leeres Thema übernimmt das obere.
- **(160)** Aus einer Datei (`core/dateitext.js`), ohne eigene Abhängigkeit: ZIP über
  `DecompressionStream`, PDF über das vorhandene pdf.js, lazy. Aus Fließtext entstehen nie
  fertige Karten, die Rückseite bleibt eigene Arbeit.
- **(62)** Der Quizlet-Knopf ist ein Lesezeichen (`core/quizletknopf.js`): läuft auf
  quizlet.com, benutzt nichts von außerhalb, altes JavaScript, endet auf `void 0`. Quizlet
  sperrt automatische Browser aus, geprüft wird an nachgebauten Seiten. Ein eingefügter
  Quizlet-Link ist keine Karte (`nurQuizletLink`).
- **(65, 114)** Quizlet aus einer Datei (`core/quizletdatei.js`), erkannt am Inhalt: Am iPhone
  ist Webarchiv der gute Weg, PDF der Ersatz. pdf.js steht nicht im Vorrat des
  Dienst-Arbeiters. Beispieldateien in `test/daten`.
- **(187)** Mehrere Stapeldateien oder ein Ordner: `webkitGetAsEntry` vor dem ersten `await`
  holen, sonst ist die Liste leer. Ein neues Fach entsteht nur einmal.
- **(180)** Stapeldateien prüft `core/stapelpruefung.js` (Werkzeug
  `werkzeug/stapeldatei-pruefen.mjs`): Ein einfacher Backslash in JSON wird bei `\f`, `\t`,
  `\n` still zum Steuerzeichen. Der Skill `anchor-stapel` bringt denselben Prüfer in Python
  mit; wer eine Regel ändert, ändert beide.
- **(5)** `ki.frage` verlangt den Namen einer Anweisung aus `prompts/`, nie einen Text.

## Ähnliche Stapel

- **(255)** `core/aehnlich.js` vergleicht Karten nach ihren Wörtern, seltene wiegen mehr. Die Seite
  zeigt Paare und Vorderseiten, sie löscht und verschiebt nichts: Welcher Stapel bleibt, hängt am
  Lernstand, und das entscheidet der Nutzer. Für den Vorschlag auf der Startseite sucht
  `ui/doppelte.js` im Leerlauf, in Stücken von wenigen Millisekunden, höchstens einmal je Änderung
  an Stapeln und Karten (`bestandsMarke`), und merkt sich die Funde im Gerät. Vorgeschlagen wird nur
  wirklich Doppeltes (`istDoppelt`): Bloß Verwandtes zeigt allein die Seite. Zahlen und Zeichen
  müssen in Folge stimmen (`formelzeichen`), sonst gälten zwei Übungsblätter nach einer Vorlage als eines. Weggetippt ist ein
  Fund auf allen Geräten (217), ein neuer kommt trotzdem.

## Papierkorb

- **(99)** Gelöschtes lässt sich ansehen (`/papierkorb/<ordner|stapel>/<id>`). „Nur
  ausprobieren“ startet einen Probelauf (`ui/KorbLauf.jsx`): ein zweiter Bestand im
  Arbeitsspeicher mit `stummeDb` (`core/papierkorb.js`), nichts wird gespeichert oder
  abgeglichen. Dort fehlen Stift, Stern, Haken und Aufnahme (`NurAnsehen`), und `gehe()`
  leitet Wege zum Probestapel um.
- Gelöschtes bleibt `KORB_TAGE` (60) Tage; Karten ohne Rückfrage löschen, dafür Rückgängig.
