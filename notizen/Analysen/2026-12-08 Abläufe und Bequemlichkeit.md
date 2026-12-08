# Abläufe und Bequemlichkeit (8. Dezember 2026)

Auftrag: die App auf Abläufe prüfen, die sie unbequemer machen als andere
Apps — verdeckter Text, verschwindende Leisten, zu viel Text bei
Selbsterklärendem und mehr — und nach Mustern suchen. **Nichts umgesetzt.**

## Wie geprüft

- Gebaute App, Chromium am Handymaß (390 × 844, Touch), Beispieldaten,
  Erscheinungsbild „Anchor grün“ (die Vorgabe beim ersten Start).
- Rund 45 Seiten und Zustände: Start (leer, mit Daten, mit offener Runde),
  Fächer, Fachseite, Alle Stapel, Stapelansicht, Editor, Abrufen in jeder
  Phase, Karteikarten, Lernen, Test, Schreiben, Zuordnen, Fragen, Erstellen-
  Blatt, Seitenleiste, alle Einstellungen, Punkte, Fehlerheft, Kalibrierung,
  Fortschritt, Hilfe, Auswertung, Papierkorb.
- Je Seite gemessen: abgeschnittener Text, Knöpfe unter festen Leisten,
  Schriftgröße unter 12,5 px, Tippziele unter 36 px, Zeichenzahl, Seitenhöhe
  in Bildschirmen. Dazu jedes Foto angesehen.
- Grenzen: kein echtes iPhone, keine echte Bildschirmtastatur. Keine
  Konsolenfehler, nirgends seitlicher Überlauf.

## A. Echte Fehler

✅ 1–6 behoben am selben Tag (siehe `notizen/Aufgaben/2026-12-08 Fehler aus der UX-Durchsicht behoben.md`).

1. **„Fragen“ zeigt die Logo-Leiste doppelt** und behält die Navigierleiste.
   `/fragen` wird im normalen Seitenrahmen gezeichnet (`App.jsx`, `inhalt =
   <Fragen …>`), bringt aber als Modus über `ModusRahmen` einen eigenen
   `MenueStreifen` mit. Alle anderen Modi laufen als Vollbild.
2. **Der Hinweis nach dem ersten „Nochmal“ läuft im Abrufen links und rechts
   aus dem Bild** („…ewusst: Die Karte kommt in dieser Runde nach ein paar
   Karten w…“). `.rueckgaengig-leiste` setzt `white-space: nowrap`, und
   `.rueckgaengig-hinweis` erbt das. Betrifft jeden Erstmal-Hinweis (erstes
   Nochmal, erstes „sicher, aber falsch“, erste Stilllegung) — also genau den
   Text, der einmal gelesen werden soll.
3. **Offene Runde verdeckt den Lernsnack auf der Startseite.** Die
   Rundenleiste („Abrufen · 2 von 11 · Fortsetzen“) liegt über dem unteren
   Teil des Antwortfelds und über „Fertig“; der +-Knopf sitzt zusätzlich auf
   dem Feld. Am Handy stehen dann unten drei Schichten übereinander
   (Navigierleiste 66 px, Rundenleiste 54 px, +-Knopf 54 px).
4. **Im Erscheinungsbild „Anchor grün“ ist der Akzent fast unsichtbar.**
   Akzent `#064237` auf Grund `#0e1725` ergibt etwa 1,6 : 1 (nötig: 3 : 1 für
   Symbole, 4,5 : 1 für Text). 46 Regeln im Stilblatt färben Text oder
   Symbole mit `--akzent`. Sichtbar unter anderem: „Start“ in der
   Navigierleiste, wenn aktiv; „Abrufen“ in der Seitenleiste; das Symbol im
   Kopf des Lernsnacks; „Fortsetzen“ in der Rundenleiste; „Aus Quizlet“ im
   Erstellen-Blatt; „Lernen“ in den Einstellungen. Regel 178 hat nur „Gut“
   geflickt — es ist dasselbe Problem an vielen Stellen, und es trifft die
   Vorgabe, also jeden neuen Nutzer.
5. **Der Titel im Kopf der Modi ist fest eine Serifenschrift**
   (`gemeinsam.jsx`: `fontFamily: "var(--serifen)"`) und folgt nicht dem
   gewählten Erscheinungsbild. Daneben stehen Seitentitel in der
   Kartenschrift — „Abrufen — Geographie“ sieht aus wie aus einer anderen App.
6. **Erster Start: Text und Knopf widersprechen sich.** „Leg deinen ersten
   Stapel an …“, der Knopf darunter heißt „Fächer anlegen“ und führt zur
   Fächerseite.
7. **„Weiterschreiben“ ist größer als die Beschriftung daneben** (Einschätzung
   im Abrufen): Der Stift-Knopf steht in Fließtextgröße neben dem kleinen
   „Deine Antwort“ und wirkt wie eine Überschrift.

## B. Verdeckt und schwebend

- **Der +-Knopf liegt auf fast jeder Seite über Inhalt**: auf „Nachprüfen“
  (Start), auf der Kachel „Fortschritt“ (Schnell), auf der zweiten
  Stapelkachel (Fachseite), auf dem Lernsnack-Feld. Er tritt nur beim
  Scrollen nach unten beiseite — in Ruhe verdeckt er.
- **Nach dem Aufdecken liegt „Selbst sprechen“ halb unter der Knopfzone.**
  Die Zone ist mit vier Bewertungen 271 px hoch; die Lösung rollt hinein,
  der Knopf darunter nicht.
- **Karteikarten: Einstellungen stehen über der Karte** (Abfrage-Auswahl,
  „Nur Markierte“, ein einzelnes „?“). Sie schieben die Karte bei jedem
  Öffnen um rund 130 px nach unten. Quizlet und Anki legen so etwas in ein
  Optionsblatt.

## C. Zu viel Text, wo es sich selbst erklärt

| Seite | Zeichen | Höhe | Anmerkung |
|---|---|---|---|
| Fehlerheft | 16 500 | 28 Bildschirme | zwei Erklärabsätze oben, dann jede Abfrage als lange Zeile |
| Editor (15 Karten) | 2 300 | 11 Bildschirme | rund 550 px je Karte; Quizlet etwa 200 |
| Fortschritt | 3 400 | 7 Bildschirme | |
| Stapelansicht | 3 200 | 5 Bildschirme | Modi erst unter dem Lernsnack |

- **Der Schalter „Minimal“ greift nicht**: `erklaerungen` ist seit der
  Vorgabe aus, gemessen standen auf keiner Seite `.erklaerung`-Texte — und
  trotzdem stehen lange Absätze da. Sie tragen die Klasse nicht:
  Fehlerheft („Alles, was du im gewählten Zeitraum …“, „Diese Karten hast du
  immer wieder gewusst …“), Fragen („Quer durch, ohne Rücksicht auf den
  Plan …“), Fußtext der Fachseite („‚Abrufen‘ nimmt das ganze Fach …“),
  Zielbehaltung auf der Fächerseite, Erklärung unter der Rundengröße.
- **Der Kopf jeder Frage im Abrufen ist vier Zeilen lang**
  („Geographie · Hauptstädte Nord- und Mittelamerikas · Land → Hauptstadt“),
  eingeklemmt neben vier Symbolen. Die Frage selbst rutscht dadurch nach
  unten. Anki zeigt davon nichts, Quizlet höchstens den Stapel.
- **Fachseite: sieben Knöpfe vor dem ersten Stapel** (Abrufen, Auswahl,
  Fragen, Ordner, Stapel hinzufügen, Stapeldatei einlesen, Neuer Stapel),
  dazu der +-Knopf, der „Neuer Stapel“ noch einmal anbietet.

## D. Nicht selbsterklärend (das Gegenteil: zu wenig)

- **Balken an den Stapelkacheln ohne Legende**: grau, gelb, dunkelgrün, grün.
  Die Legende gibt es nur in der Stapelansicht unter „Fortschritt“.
- **„heute“ rechts an jeder Stapelkachel** — heute was? (gelernt? fällig?)
- **Selbstlauf als „>“-Symbol im Kopf der Karteikarten**: sieht aus wie
  „nächste Karte“.
- **Seitenleiste: „🔥 85 · 95 %“** ohne Wort dazu.
- **Punkte: „Übernehmen“** (was?) und ein Symbol oben rechts ohne Text.
- **Zwölf-Punkt-Zahlen für das Wichtigste**: „19 fällig“, „20 neu“,
  „22 ungesehen“, „2 hängt“ sind die kleinsten Texte der Fächer- und
  Fachseite — kleiner als die Beschreibung der Stapel.

## E. Vergleich mit anderen Apps

**Was andere haben und Anchor nicht (oder schwerer):**

- *Optionen hinter einem Knopf* (Quizlet, Anki): Abfragerichtung, Mischen,
  Markierte — in Anchor vor dem Inhalt (Karteikarten, Lernen, Fragen).
- *Kompakter Editor* (Quizlet: zwei Felder je Zeile, Bild als kleines
  Symbol): In Anchor trägt jede Karte Art, Bild, Selbst sprechen, Hinweis,
  Kernpunkt, Merkhilfe, Pflichtbegriffe offen — auch wenn sie leer sind.
- *Ein Ort für schwebende Elemente* (Apple: Tab-Leiste, darüber höchstens
  eine Mini-Leiste wie in Musik): Anchor stapelt Navigierleiste,
  Rundenleiste, +-Knopf, Rückgängig-Leiste und Knopfzone unabhängig.
- *Ein Abschluss für heute* (Anki: „Glückwunsch, für heute fertig“, Duolingo):
  Anchor zeigt nach der Runde eine weitere Runde an, aber keinen klaren
  „Feierabend“.

**Was Anchor hat und andere nicht — gewollt, also kein Fehler:**

- Einschätzung *und* Bewertung je Karte (Anki: nur Bewertung). Das ist
  ein Schritt mehr und der Kern der Kalibrierung.
- Tippen vor dem Aufdecken (Anki: nur ansehen). Leitsatz.
- Keine Selbstauswahl von Karten, kein Wischen im Abrufen. Leitsatz.

Diese Punkte bleiben. Alles Folgende macht die App bequemer, **ohne** das
Abrufen zu erleichtern.

## F. Muster

1. **Jede Funktion bringt ihren eigenen Erklärsatz mit.** Die Hilfe-Seite
   („Fragen zur App“, 31 Fragen) gibt es — trotzdem steht der Text auch an
   Ort und Stelle, und ohne Klasse `erklaerung`, also auch bei „Minimal“.
   Mit jeder Regel in CLAUDE.md wuchs ein Absatz in der Oberfläche.
2. **Schwebende Schichten werden einzeln gebaut, nicht gemeinsam.** Jede hat
   ihren eigenen Platzhalter (`.mit-plus`, `.mit-runde`,
   `.knopf-zone-platz`) — keine weiß von den anderen. Daher Fehler 3 und der
   +-Knopf über Inhalt.
3. **Farbe nach Rolle statt nach Lesbarkeit.** `--akzent` ist zugleich
   Knopffläche und Schriftfarbe. Bei hellem Akzent geht beides, bei
   „Anchor grün“ nur die Fläche (Fehler 4, früher Regel 178).
4. **Einstellungen vor dem Inhalt.** Karteikarten, Lernen, Test, Fragen,
   Fachseite: Erst Wahl, dann Sache. Bei Quizlet und Apple ist es umgekehrt.
5. **Zahlen klein, Beschreibungen groß.** Die Zahl, nach der man entscheidet,
   ist das Kleinste auf der Kachel.
6. **Sonderwege außerhalb des Rahmens.** „Fragen“ ist ein Modus, wird aber
   als Seite gezeichnet (Fehler 1) — wie früher der Lernsnack, der seinen
   eigenen Übergang brauchte.

## G. Vorschläge, nach Nutzen geordnet

Jeweils: was — warum — Aufwand (klein/mittel/groß).

1. **Akzent als Schriftfarbe prüfen** — `--akzent-schrift` einführen, aus
   dem Akzent abgeleitet und auf mindestens 4,5 : 1 gegen `--grund`
   aufgehellt; die 46 Stellen nehmen diese. Behebt Fehler 4 überall auf
   einmal und für jedes eigene Erscheinungsbild. — mittel.
2. **Hinweistext in der Rückgängig-Leiste umbrechen** (`white-space: normal`
   für `.rueckgaengig-hinweis`). — klein.
3. **„Fragen“ als Vollbild-Modus** wie die anderen (Weg vor dem
   Seitenrahmen auswerten). — klein.
4. **Ein Unterbau für das Untere**: eine Stelle in `App.jsx`, die weiß,
   was unten schwebt (Navigierleiste, Rundenleiste, +-Knopf) und den Platz
   als eine Variable setzt. Auf der Startseite mit offener Runde den
   +-Knopf ausblenden oder in die Rundenleiste rücken. — mittel.
5. **Erklärabsätze hinter „?“ oder unter die Klasse `erklaerung`**:
   Fehlerheft, Fragen, Fachseite unten, Zielbehaltung. Ein Satz bleibt
   stehen, der Rest geht in `core/hilfe.js`. — klein je Seite.
6. **Kopf der Frage im Abrufen auf eine Zeile**: nur Stapel (mit Ellipse),
   Fach und Richtung per Tipp. — klein.
7. **Karteikarten-Optionen ins „···“** (Abfrage, Nur Markierte, Selbstlauf,
   Mischen) — das Menü gibt es seit gestern. Die Karte beginnt dann oben. —
   klein.
8. **Editor: leere Zusatzfelder zuklappen** („+ Hinweis“, „+ Merkhilfe“ …
   als eine Zeile kleiner Knöpfe), Karte rund halb so hoch. — mittel.
9. **Zahlen auf den Kacheln größer als der Text**, die Balkenlegende als
   kleine Punkte unter dem ersten Balken einer Liste, „heute“ ausschreiben
   („zuletzt heute“). — klein.
10. **Titel im Modus-Kopf in der Oberflächenschrift** (Fehler 5). — klein.
11. **Erster Start**: Text und Knopf angleichen („Leg dein erstes Fach
    an“ oder Knopf „Stapel anlegen“). — klein.
12. **Fachseite entschlacken**: Ordner, Stapel hinzufügen, Stapeldatei in
    ein Menü „Hinzufügen …“ neben „Neuer Stapel“. — klein.
13. **„Für heute fertig“** nach der letzten fälligen Karte: ein ruhiger
    Abschluss statt sofort die nächste Runde. Das erleichtert kein Abrufen,
    es beendet es sauber. — klein, braucht Rückfrage (Regel 7: „weitermachen“
    ist gewollt).

Nicht vorgeschlagen, weil es den Leitsatz bricht: Einschätzung weglassen,
Antwort ohne Tippen zeigen, Wischen im Abrufen.

## Offen

- Am echten iPhone prüfen: Tastatur offen im Lernsnack mit Rundenleiste;
  Serifenschrift im Modus-Kopf (Iowan Old Style ist dort vorhanden).
