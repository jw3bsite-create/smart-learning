# Fächer, Klausuren, Punkte, Gleichungen

## Fächer und Ordner

- **(51)** Ordner in Fächern sind gewöhnliche Ordner mit `subjectId` (`core/fachordner.js`),
  kein zweites System. Auflösen statt löschen: Die Stapel rücken hinauf.
- **(142)** Eigene Reihenfolge: `subjects.reihenfolge`, sortiert im Datenspeicher
  (`faecherSortiert`), `faecherOrdnen` schreibt nur Verschobene.
- **(214)** Herkunft eines Stapels als Weg: `stapelHerkunft`. Wer Beispielfächer löscht,
  behält deren Stapel; `ui/BeispielRest.jsx` räumt auf.
- Fachfarben sind frei wählbar; Fläche und Schrift leitet `fachToene` daraus ab (DESIGN.md).

## Klausuren

- **(76)** Mehrere je Fach (`core/klausuren.js`, `subjects.klausuren` mit Ordnern und
  Stapeln; nichts zugeordnet heißt ganzes Fach). `pruefungsdatum` leitet der Datenspeicher aus
  der nächsten ab (`mitKlausurTermin`): Wer liest, bekommt es fertig, wer schreibt, schreibt
  `klausuren`. Endspurt nimmt nur die Stapel der nächsten Klausur.
- **(31)** Kalenderdateien (.ics) müssen gefaltet und maskiert werden, sonst verwerfen Apple und
  Google sie still (`core/kalender.js`). Kennungen aus dem Fach, damit ein zweites Einlesen
  denselben Termin aktualisiert.
- Prüfungszeiten und Pflichtlektüren sind leer und werden nicht geraten.

## Punkte

- **(149)** Fachpunkte wie auf dem Zeugnis (`zeugnisPunkte`): ab ,5 aufgerundet.
  `fachPunkte().punkte` ist diese ganze Zahl, `genau` der Schnitt dahinter; alles rechnet mit
  den Zeugnispunkten, die Anzeige folgt `punkteAnzeige`.
- **(131)** Eingeklammerte Fächer zählen nicht: neue Schnitte immer über `zaehltMit`, nie über
  `!f.deleted` allein.
- **(78, 84)** Verschenkt ist 15 minus Bestfall (`fachBestfall`, `halbjahrVerschenkt`,
  `ausstehendVon`). Erreicht, verschenkt und Hochrechnung ergeben höchstens 900.
- **(206)** Schriftlich zu mündlich für alle Fächer (`notenVerhaeltnis`, `mitVerhaeltnis`): Der
  Datenspeicher gibt `notenfaecher` umgerechnet heraus, geschrieben wird der gespeicherte
  Stand. Ein Fach mit eigenen Gewichten (`artGewichtEigen`) behält sie.
- **(148)** Leistungen nur über die Handlungen im Bestand ändern (daten.md).
- **(71)** Zahlenfelder mit Komma nie als `type="number"`, am iPhone fehlt dort das Komma.
  Textfeld mit `inputMode="decimal"`, das seinen Text behält (`ui/ZahlFeld.jsx`, `zahlLesen`).
  Leistungen ohne Punkte (`null`) zählen nicht mit.
- **(236)** Ausprobieren heißt ziehen: Probewerte leben nur in der offenen Seite (`mitProbe`)
  und werden nie gespeichert, bis man sie einträgt.
- **(250)** Am Telefon hebt sich eine Säule erst nach 0,3 s ruhigem Halten (`punkte/Saeule.jsx`),
  vorher scrollt die Seite. Beim Wischen über die Punkte verstellte sich sonst ein Schnitt.
- **(254)** Der Tag des Abiturs (`core/abitur.js`) liegt als `abitur` in `stellen`, damit er mit
  Sicherung und Abgleich geht. `jahr: null` heißt gefragt und abgelehnt; es wird nie zweimal
  gefragt. Auf Plan und Runden wirkt er nicht. Neue Termine kommen in `TERMINE`, sobald das
  Kultusministerium sie nennt, bis dahin steht „etwa“ davor.
- **271** Fehlende Fächer (`core/halbjahrwechsel.js`): Verglichen wird mit dem nächsten früheren
  Halbjahr, über den Namen. Ähnliches („Inf“, „Informatik“, `core/fachnamen.js`) gilt nie von selbst
  als dasselbe, auch nicht beim Anlegen: Dort fragt die App, ob es das vorhandene ist. Nichts
  wird ungefragt eingetragen. Jede Antwort ist ein eigener Eintrag in `stellen`
  (`halbjahr:<hj>:<fach>`): In einem gemeinsamen verlöre beim Abgleich ein Gerät seine.
  `notenfaecherZuruecknehmen` lässt stehen, worin Punkte sind und was der Abgleich vereint hat.
- **272** Welches Lernfach zu Punkten gehört, sagt überall `lernfachZu`: verknüpft, sonst gleicher
  Name. Nur nach `subjectId` gesucht, fehlten auf der Fachkarte die Punkte aller Fächer, die vor
  ihrem Lernfach eingetragen wurden. In einem Halbjahr mit einem verknüpften Fach gilt nur dieses
  (`notenfaecherZu`), sonst zeigte die Karte „Informatik“, obwohl „IT“ verknüpft ist.
- **(neu)** Fächer zusammenlegen (`core/faecherzusammen.js`): Lernfächer, Punkte aller Halbjahre und
  alles, was daran hängt, in einem Zug, nach einer Kopie. Was sich widerspricht (`FRAGEN`), entscheidet
  der Mensch, vorausgewählt ist nichts. Ein nur verknüpftes Punktefach mit fremdem Namen (Seminarkurs)
  zieht mit um, wird aber nicht umbenannt. Den Namen eines dritten Fachs nimmt es nicht an: Das liefe
  beim nächsten Abgleich ungefragt mit hinein (`notenVereinen`).
- Die Abiturnote wird nicht gerechnet: Block I und II, Einbringungspflichten und doppelt
  gewichtete Kurse stehen in der Verordnung des Jahrgangs. Ziele und Hochrechnung sind ein
  grobes Gerüst und so beschriftet.

## Gleichung des Tages

- **(112, 132)** Nur mit einem Fach, dessen Name „Chemie“ enthält. Geprüft an der Atom- und
  Ladungsbilanz (`core/reaktionen.js`), nicht an einer gespeicherten Lösung. Kürzbar zählt
  nicht als gelöst. Hinweise und Lösungsweg werden gerechnet. Lösung erst nach zwei
  Versuchen, „Ich komme nicht drauf“ zählt nicht als gelöst.
- **(147, 151)** Namen verdecken das fehlende Teilchen bis zur Lösung (`namenZeigen`). Aufgaben
  stehen in `core/reaktionen-vorrat.js`; ein neuer Pool geht durch
  `werkzeug/reaktionen-einlesen.mjs` (prüft, entfernt Dubletten, rät keine Namen).
