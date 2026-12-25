# Übungen, Schnellrunde, Fehlerheft, Erklären, Prüfungen

Alles hier trägt `flag: "practice"` und rührt keine Termine an (Ausnahme: das Fehlerheft
liest nur). Gemeinsames liegt in `modes/gemeinsam.js` und `ui/ueben/*`, die Reihe selbst
ohne Oberfläche in `core/uebungsreihe.js`.

## Antworten vergleichen

- **(44)** Vokabelregeln gelten nicht für Rechnungen: `normalisiere` wirft Klammern,
  Minuszeichen und Tippfehler weg. Für Rechnungen und Zahlen entscheidet `gleichwertig` /
  `istMathe` in `core/text.js`, streng.
- **(109)** `urteilen`: kurze Antworten automatisch; über drei Wörter bewertet der Mensch,
  außer sie stimmen wortgleich. Pflichtbegriffe (`karte.pflicht`): alle genannt heißt
  richtig, sonst falsch mit Liste. Nur in Übungen, im Abrufen bleibt Regel 1. Verbucht wird
  erst nach dem Urteil.
- **(259)** Zahlen sind keine Tippfehler: Steht in der Antwort eine andere Zahl, ist sie falsch,
  auch im Text („im Jahr 1798“). Ein Komma vor einer Ziffer trennt keine Antworten. Wer alles
  hinschreibt, was auf der Karte steht, hat immer recht.
- **(90)** Wer einen Durchgang neu beginnt, setzt auch seine Zählungen zurück.
- **(F3)** Frische Länge beim Weiterschalten, sonst endet eine Runde zu früh.
- **(F2)** Keine Nebenwirkungen im Zustandsaktualisierer, React ruft ihn im Prüflauf
  doppelt auf (siehe `Meteor.jsx`).

## Karteikarten

- **(64)** Gewischt wird nur in Übungen, nie im Abrufen: Dort steht vor jeder Bewertung das
  Aufdecken. `useQuerzug` (`ui/wischen.js`, Rechnung in `core/wisch.js`):
  - Beim Ziehen nie neu zeichnen, die Verschiebung geht direkt ans Element.
  - Der Zug hängt an dem, was stehen bleibt (`.karten-buehne`), nicht an der Karte.
  - `touch-action: pan-y` reicht am iPhone nicht: Ein nicht passiver `touchmove`-Horcher
    wehrt das Blättern ab, sobald der Zug eher waagrecht ist.
  - Nach dem Flug steht die Fläche ohne Gleiten wieder in der Mitte.
  - Weit oder schnell zählt; ein zweiter Wisch während des Flugs vollendet den ersten.
- **(185)** Nach oben wischen heißt „Mit Mühe“ (Taste M): Note Schwer als Übung, schiebt
  nichts ein. Abwärts blättert die Seite. Am Ende bietet `mitMuehe` sie noch einmal an.
- **(89)** Ein Abbruch (`pointercancel`) ist kein Tippen: Gedreht wird nur ohne
  nennenswerte Bewegung.
- **(217, 193)** Der Durchgang je Stapel gilt ein Jahr (`standGilt`) und passt sich an neue
  und fehlende Karten an (`core/karteikartenstand.js`), statt neu zu beginnen. Wer nur
  öffnet, schreibt nichts, sonst verdrängte er den Stand vom anderen Gerät.
- **(167)** Von allein weiter (`core/selbstlauf.js`): Denk- und Lesezeit nach der
  Wortzahl (`zeitenFuer`), still bei verborgener Seite. Eine von selbst gedrehte Karte wird
  **ohne Erinnerungszeit** verbucht (`vonSelbst`), sonst verschöbe die Denkzeit die Wiedervorlage.
- **(173)** Die Zeile zählt Karten, nicht Versuche (`standJeKarte`): Es gilt die letzte
  Antwort. Die Fehlerzahl am Ende zählt Versuche und heißt „Fehler“.
- **(176)** Rückgängig (Taste Z) nimmt Antwort, `progress`, Folge, Stelle und Zeit zurück
  (`antwortZuruecknehmen`). Die Sitzung wird erst gemerkt, wenn nichts mehr
  zurückzunehmen ist, oder sofort beim Verlassen, sonst ging sie verloren.
- **(195)** Fehlerliste je Stapel (`fehlerlisteStapel`): letzte Antwort „Noch üben“ in den
  letzten 60 Tagen, gelesen aus `reviews`, also ohne eigene Ablage und mit abgeglichen.
- **(170)** Bilder vergrößern: Die Masken kommen mit und bleiben zu, sonst wäre es ein Weg an
  der Lösung vorbei. React-Ereignisse laufen durch das Portal zurück, die Hülle `HALTEN`
  hält sie auf. Im Abrufen erst nach dem Aufdecken (174).
- **(174)** Lösungsseite ohne eigenes Bild: das Fragebild offen, wenn es Masken trägt
  (`loesungsBild`).

## Lernen, Test, Zuordnen, Meteor

- **(67, 104, 199)** Lernen (`core/lernsitzung.js`): Stufen neu, bekannt, gemeistert, Stand je
  Stapel. `rundeBauen`: bis zu einem Drittel früher Begonnenes, dann Neues; die Karten der
  letzten Runde kommen zuletzt, eine schon bekannte steht am Ende. „Beide Richtungen“ heißt
  „Zufällig je Karte“. Wer begonnen hat, landet gleich bei der ersten Frage.
- **(110)** Der Balken hat Stücke: gemeistert und bekannt (`lernBalken`).
- **(117)** Zuordnen läuft mit Hundertsteln (`zeitGenau`) über requestAnimationFrame, am
  Element statt im Zustand.
- „War doch richtig“ nimmt die falsche Antwort ganz zurück, auch aus dem Fehlerheft.

## Schnellrunde und Härtetest

- **(7)** Die Schnellrunde (`core/mischen.js`, `modes/Fragen.jsx`, Kennung `fragen`) stellt auf
  Zuruf eine Runde zusammen und verschiebt keine Termine. Ohne diese Trennung wäre sie die
  Hintertür, durch die man sich seine Wiederholungen selbst zusammenstellt.
- **(196)** Härtetest (`core/haerte.js`, `/fragen/haerte`): Zeitdruck, nur Schwaches
  (`istSchwach`, nie Ungesehenes), nur die nächste Klausur. Drei Schalter auf derselben Seite (214).

## Fehlerheft

- **(32)** Es reicht der Schnellrunde Schlüssel herein (`bereich.schluessel`,
  `<karte>:<richtung>`). Geübt wird daraus als Übung, die Termine bleiben beim Plan.
- **(94)** „Fehler von gestern“ (`fehlerVonGestern`) ist alles Falsche vom vorigen Lerntag;
  was heute schon geübt wurde, fällt heraus. Die Nachprüfung „vor einer Woche sicher“
  (`sicherVorEinerWoche`) steht unter den Vorschlägen.
- **(231)** „Aus dem Heft nehmen“ (`ausHeftNehmen`) gilt, bis die Karte wieder falsch ist.

## Thema, Aufgaben, Erklären, Prüfungen

- Thema und Aufgaben: abrufen.md, 125 und 126.
- **(F4)** Beim Tippen nicht in die Datenbank schreiben. Entwürfe (Erklären, Prüfung) liegen
  bis zum Speichern im Gerät.
- **276** Erklären fragt vor dem Schreiben kurz nach dem Sprachmodell (`useModellDa`) und sagt, wenn
  es nicht antwortet. Behalten wird vor dem Fragen: Der Entwurf liegt nur in diesem Gerät, und das
  Ergebnis gehört zu seiner Fassung (`mitErgebnis`), auch wenn inzwischen eine neuere dasteht.
  Ungeprüft bleiben die alten Rückfragen stehen.
- Prüfungen laufen auf Zeit, alles andere nach Kartenmenge. Läuft die Zeit ab, während die
  App zu ist, gilt das Ende der Zeit als Abgabe.
- **(8)** Keine Note durch das Modell: Hinweise zur Gliederung ja, Punkte nein.
- **(69)** Tutoren sind ausgeblendet (Wunsch vom 19.11.2026): Der Eintrag fehlt, der Weg
  `/tutor` besteht. Drift erkennt `core/drift.js`.
