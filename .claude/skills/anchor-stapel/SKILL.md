---
name: anchor-stapel
description: Erstellt Lernstapel für die App Anchor als Stapeldatei im richtigen Format (JSON „anchor-stapel“ Fassung 1, ersatzweise CSV) und prüft sie, bevor sie zum Nutzer geht. Immer benutzen, wenn aus Arbeitsblättern, PDFs, Fotos, Mitschriften, Vokabellisten, Quizlet-Listen oder einem Thema Karteikarten, Lernkarten, Abfragekarten, ein Stapel oder eine Stapeldatei für Anchor (früher Karteikasten / Smart Learning) entstehen sollen — auch wenn nur „mach mir Karten dazu“, „pack das in die App“ oder „Stapel zu Kapitel 3“ gesagt wird und kein Format genannt ist. Nicht für Änderungen am Code der App selbst.
---

# Stapeldateien für Anchor

Anchor liest einen ganzen Stapel aus einer Datei ein („Stapeldatei einlesen“).
Dieser Skill sorgt dafür, dass die Datei beim ersten Versuch passt — und dass
die Karten zum Lernweg der App passen.

## Worum es der App geht

Anchor ist kein Wissensspeicher, sondern zwingt zum **Abrufen** und verteilt
es über Monate. Eine Karte ist gut, wenn man die Antwort aus dem Kopf holen
muss und danach ehrlich sagen kann, ob man sie wusste. Daraus folgt:

- **Eine Sache je Karte.** Eine Rückseite mit fünf Fakten lässt sich nicht
  ehrlich bewerten. Lange Antworten bekommen Kernpunkte (`•`), siehe unten.
- **Die Antwort steht nicht in der Frage** und lässt sich nicht erraten
  (keine Ja/Nein-Fragen, keine Auswahl — Multiple Choice gibt es im Abrufen
  nicht).
- **Hinweise sparsam**: nur, wo man ohne sie gar nicht anfangen könnte. Ein
  Hinweis, der die Antwort halb verrät, nimmt dem Abrufen die Wirkung.
- **Rückseite knapp und vollständig.** Was man beim Bewerten vergleichen
  muss, steht da; Erklärprosa nicht.
- **Keine Nebeninformationen.** Auf die Karte kommt nur, was gefragt ist
  und was man zum ehrlichen Bewerten braucht. Nicht dazu: Herkunft
  („aus Aufgabe 3b“, „S. 42“), Jahreszahlen, Namen oder Beispiele, nach
  denen niemand gefragt hat, Klammerzusätze („auch: …“, „vgl. …“),
  Merksätze zur Motivation, Wiederholungen der Frage in der Antwort.
  Jedes zusätzliche Wort auf der Rückseite ist etwas, das man beim
  Bewerten mitprüfen müsste — oder überliest. Wenn eine Zusatzangabe
  wirklich gelernt werden soll, ist sie eine eigene Karte. Im Zweifel
  weglassen und den Nutzer fragen. (Wunsch des Nutzers, 16.12.2026.)

## Ablauf

1. **Das ganze Material durchsehen**, nicht nur die genannten Aufgaben.
2. **Der Nutzer wählt die Aufgaben**, nicht Claude — das Aussuchen gehört zum
   Lernen. Nennt er keine, fragen, welche. Fehlt in seiner Auswahl ein
   **Aufgabentyp**, der im Material vorkommt (etwa nur Rechnungen gewählt,
   aber das Blatt hat auch Begriffsfragen), nicht still ergänzen, sondern
   darauf hinweisen und nachfragen.
3. **Kartenart je Inhalt wählen** (Tabelle unten).
4. **Datei schreiben** — JSON, außer der Nutzer will ausdrücklich eine
   Tabelle. Titel = Thema des Stapels; `fach` = der Name, den der Nutzer für
   sein Fach benutzt (die App sucht es ohne Rücksicht auf Groß- und
   Kleinschreibung und bietet sonst „Neues Fach …“ an).
5. **Prüfen** (siehe „Prüfen“) und korrigieren, bis kein Fehler und keine
   Warnung bleibt.
6. **Übergeben** (siehe „Übergeben“) und sagen, wie viele Karten welcher Art
   es sind.

## Das Format

```json
{
  "format": "anchor-stapel",
  "fassung": 1,
  "titel": "Ableitungsregeln",
  "fach": "Mathematik",
  "beschreibung": "Arbeitsblatt 4, Aufgaben 1–3",
  "karten": [
    { "vorderseite": "Ableitung von $x^n$", "rueckseite": "$n \\cdot x^{n-1}$" }
  ]
}
```

`format`, `fassung` und `karten` (mindestens eine) sind Pflicht; `titel`,
`fach`, `beschreibung` sollten da sein. Dateikodierung UTF-8, Umlaute direkt
schreiben.

### Kartenarten (`art`)

| Inhalt | `art` | Pflichtfelder |
|---|---|---|
| Begriff, Frage, Vokabel, Definition, Fakt | weglassen (= `frei`) | `vorderseite`, `rueckseite` |
| Merksatz, Formel, Satz mit Schlüsselwort | `cloze` | `vorderseite` mit `{{Lücke}}` |
| Rechenweg, Herleitung, Verfahren in Schritten | `mehrschritt` | `vorderseite`, `schritte` |
| Prüfungsaufgabe mit Operator und Bewertung | `aufgabe` | `vorderseite`, `rueckseite`, `operator` |

Bildkarten (`bild`) gehen **nicht** über eine Datei — Bilder samt Masken legt
der Nutzer in der App an. Andere Werte für `art` lehnt die App ab.

**Frei** — die gewöhnliche Karte:
```json
{ "vorderseite": "Was besagt der kategorische Imperativ?",
  "rueckseite": "Handle nur nach derjenigen Maxime, durch die du zugleich wollen kannst, dass sie ein allgemeines Gesetz werde." }
```

**Lückentext** — jede `{{…}}` wird eine eigene Abfrage. Rückseite optional
(Ergänzung, die nach dem Aufdecken erscheint) — **nicht** die Lösungen der
Lücken noch einmal; die zeigt die App selbst. Eine Vorderseite mit `{{…}}`
liest die App immer als Lückentext, `"art": "cloze"` trotzdem dazuschreiben. Lücken nur um das, was man
wirklich wissen muss, nicht um Füllwörter:
```json
{ "art": "cloze",
  "vorderseite": "Für die Ableitung einer Verkettung $f(g(x))$ gilt die {{Kettenregel}}: {{$f'(g(x)) \\cdot g'(x)$}}." }
```
Eine Formel als Lücke steht **ganz** in der Lücke: `{{$…$}}`. Eine Lücke
mitten in einer Formel (`$E = {{mc^2}}$`) zerreißt sie, beide Hälften
erschienen als roher Text.

**Rechenweg** — für alles, was man in Schritten rechnet. Jeder Schritt hat eine
kurze `frage` (was jetzt zu tun ist) und eine `antwort` (das Zwischenergebnis).
Zwei bis sechs sinnvolle Schritte, keine trivialen; die Rückseite ist
optional das Endergebnis:
```json
{ "art": "mehrschritt",
  "vorderseite": "Leite $f(x) = (2x+1)^3$ ab.",
  "schritte": [
    { "frage": "Äußere Ableitung", "antwort": "$3(2x+1)^2$" },
    { "frage": "Innere Ableitung", "antwort": "$2$" },
    { "frage": "Zusammensetzen", "antwort": "$f'(x) = 6(2x+1)^2$" }
  ],
  "rueckseite": "$f'(x) = 6(2x+1)^2$" }
```
`schritte` darf auch eine Liste bloßer Texte sein; ein Schritt ohne `antwort`
fällt weg.

**Aufgabe** — Prüfungsaufgabe für den Modus „Aufgaben“ (nur dort, nicht im
Abrufen). Rückseite = Erwartungshorizont, jede Zeile `• (Punkte) Inhalt`.
`operator` ist der Operator der Aufgabenstellung (nenne, beschreibe,
erläutere, analysiere, berechne, beurteile …), `minuten` die Zeitvorgabe:
```json
{ "art": "aufgabe", "operator": "erläutere", "minuten": 10,
  "vorderseite": "Erläutere, warum Kant die Lüge auch gegenüber einem Mörder verbietet.",
  "rueckseite": "• (2) Lügeverbot als vollkommene Pflicht gegen andere\n• (2) Maxime der Lüge nicht verallgemeinerbar\n• (1) Folgen spielen für die Pflicht keine Rolle" }
```

### Felder für jede Karte

- `hinweis` — erscheint im Abrufen erst nach zehn Sekunden und auf Wunsch;
  wer ihn nutzt, kann nicht mehr „Leicht“ wählen. Darum nur, wo er hilft.
- `abschnitt` — Überschrift im Stapel. Gleiche Namen ergeben einen Abschnitt,
  in der Reihenfolge des ersten Auftretens. Lohnt sich ab etwa 15 Karten oder
  wenn das Material Kapitel hat.
- `pflichtbegriffe` — Text mit Kommas (oder Liste). In den Übungsmodi gilt
  eine getippte Antwort nur mit allen diesen Begriffen als richtig. Für
  Definitionen mit Fachbegriffen, die genannt werden müssen; nicht für jede
  Karte.

### Kernpunkte

Zeilen der Rückseite, die mit `•` beginnen, werden nach dem Aufdecken zur
Abhakliste; daraus schlägt die App die Bewertung vor. Für jede Antwort mit
mehreren Teilen (Merkmale, Gründe, Folgen) — so bleibt sie eine Karte und
lässt sich trotzdem ehrlich bewerten:
```json
{ "vorderseite": "Nenne drei Merkmale der Romantik.",
  "rueckseite": "• Sehnsucht nach dem Unendlichen\n• Hinwendung zu Natur und Volkspoesie\n• Verschmelzung der Gattungen" }
```
Zeilen trennt `\n` im JSON-Text.

### Formeln

Formeln stehen zwischen `$…$` und werden mit KaTeX gesetzt. **In JSON jeden
Backslash doppelt schreiben**: `"$\\frac{1}{2}$"`. Das ist der häufigste
Fehler, und er ist tückisch: `"\frac"` ist gültiges JSON (`\f` = Seitenvorschub),
in der App steht dann „rac{1}{2}“; ebenso `\t` (\times, \theta, \text), `\b`
(\beta), `\r` (\rho, \right), `\n` (\nu, \neq). Andere wie `\cdot` machen das
JSON ungültig.

- Hoch- und Tiefzahlen bei einfachem Text lieber als Unicode (x², H₂O, a₁) —
  das lässt sich auch beim Antworten eintippen.
- Eine Formel allein auf ihrer Zeile, größer und mittig: `$$…$$`. Sie darf über
  mehrere Zeilen gehen. Immer paarweise.
- Dezimalkomma in Formeln: `$0{,}5$`.
- Ein echtes Dollarzeichen: `\\$` im JSON.
- Chemische Formeln ohne Formelsatz: H₂SO₄, Fe³⁺, SO₄²⁻.

Formeln werden nur angezeigt, nie verglichen — die Bewertung wählt im
Abrufen immer der Mensch.

### Was die Datei nicht festlegt

Abfragerichtung (Vokabeln vorwärts/rückwärts), Tageslimit, Termine und
Lernstand gehören zum Fach bzw. zur App. Bei Vokabeln also nur eine Richtung
schreiben — Fremdwort vorne, Bedeutung hinten, wenn nichts anderes gesagt
ist —, nicht jede Vokabel doppelt.

## Tabelle statt JSON

Nur auf Wunsch oder für reine Wortlisten. Trennzeichen Tabulator, sonst `;`
(Komma nur, wenn keines der anderen vorkommt); Felder mit Trennzeichen oder
Zeilenumbruch in `"…"`. Erste Zeile mit Kopf:

```
Thema;Frage;Antwort;Hinweis
Romantik;Wer schrieb „Aus dem Leben eines Taugenichts“?;Joseph von Eichendorff;
;Leitmotiv der Romantik;die blaue Blume;Novalis
```

Erkannte Köpfe: Thema/Abschnitt/Kapitel · Frage/Vorderseite/Begriff/Wort ·
Antwort/Rückseite/Definition/Bedeutung/Lösung · Hinweis/Tipp/Eselsbrücke ·
Pflichtbegriffe. Ein leeres Thema übernimmt das darüber. Eine Frage mit
`{{…}}` und ohne Antwort wird Lückentext. Rechenwege und Aufgaben gehen nur
mit JSON. Der Titel kommt dann aus dem Dateinamen, ein Fach aus der Auswahl
beim Einlesen.

## Prüfen

Im Repository der App (es gibt `werkzeug/stapeldatei-pruefen.mjs`):

```bash
node werkzeug/stapeldatei-pruefen.mjs "Stapeldateien/Ableitungsregeln.json"
```

Es liest die Datei wie die App und meldet zusätzlich, was die App annimmt,
aber falsch zeigt: verschluckte Backslashes, Formeln, die KaTeX nicht setzen
kann, einzelne `$`, Aufgaben ohne Punkte oder Operator, Rechenwege mit einem
Schritt, doppelte Vorderseiten. Ausgang 0 = gut (✓), 1 = die App liest die
Datei nicht (✗), 2 = liest sich, aber mit Warnungen (!). Erst bei ✓ übergeben.
Ist `node_modules` nicht da, vorher `npm install`.

Ohne das Repository (etwa in claude.ai): `scripts/pruefen.py` aus diesem
Skill prüft dieselben Regeln ohne KaTeX:

```bash
python3 scripts/pruefen.py stapel.json
```

## Übergeben

- **Im Repository**: nach `Stapeldateien/<Titel>.json` schreiben (der Ordner
  ist nicht im Git — Lernmaterial gehört nicht ins öffentliche Projekt) und
  dem Nutzer die Datei schicken, wenn ein Werkzeug dafür da ist; sonst den
  Pfad nennen.
- **Im Chat ohne Dateien**: den JSON-Text in einem Codeblock ausgeben — die
  App nimmt ihn auch eingefügt an, samt der Zeichen ```json drumherum.
- Dazu ein Satz, wie es weitergeht: In Anchor auf der Fachseite (oder im Menü
  von „Alle Stapel“) „Stapeldatei einlesen“, oder unten das + → „Neuer
  Stapel“ → „Aus Datei“; Datei wählen oder Text einfügen, Fach prüfen,
  anlegen.
- Kurz nennen: Anzahl Karten je Art, Abschnitte, und was bewusst **nicht**
  drin ist (nicht gewählte Aufgaben, Bilder).

Mehr Beispiele je Fach (Mathe, Sprachen, Chemie, Gesellschaftsfächer) stehen
in `references/beispiele.md` — lesen, wenn das Fach dort vorkommt.
