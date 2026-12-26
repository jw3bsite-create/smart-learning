# Daten, Abgleich, Cloud, Sicherheit

Lies das vor jeder Änderung an `db.js`, `bestand.js`, `migrationen.js`, `sicherung.js`,
`cloud.js`, `abgleich*.js`, `form.js` oder `wolke.sql`. Lerndaten bleiben immer
vollständig; geprüft wird nur mit erfundenen Konten und Beispieldaten.

## Schreiben

- **(40)** Geschrieben wird über `core/bestand.js`, nie mit `db.put` aus der Oberfläche: Eine
  Änderung wird im Arbeitsspeicher sichtbar und geschrieben, ein Fehler landet in
  `speicherfehler`.
- **(41)** Was zusammengehört, in einem Zug (`db.schreibeMehrere`): Antwort und Termin, Karte
  und Lernstand. Der Zug wird ausdrücklich abgeschlossen (`commit`), sonst verwirft ihn ein
  Neuladen.
- **(3)** `reviews` ist nur-anhängend und wird nie destruktiv verändert.
- **(4)** Jede Schemaänderung erhöht `VERSION` in `db.js` und sichert vorher nach
  `karteikasten-sicherung`.
- **(15)** `karteikasten` und `karteikasten-sicherung` sind Adressen, keine Titel. Ein neuer
  Name hieße eine neue, leere Datenbank.
- **(43)** Änderungen an der Form von Einträgen gehören in `core/migrationen.js`, mit neuer
  Nummer und Prüfung. Eine veröffentlichte Umstellung wird nie geändert.
- **(36)** Eine Kopie ist eine neue Karte mit neuer Kennung, eine verschobene bleibt dieselbe
  (`core/auswahl.js`). Aufnahmen hängen an der Kennung und werden mitkopiert.
- Gelöschtes bleibt als Grabstein (`deleted: true`), sonst käme es beim Abgleich zurück.

- **(260)** Safari am iPhone kappt die Verbindung zur Datenbank, wenn die App länger im
  Hintergrund war. `db.js` öffnet sie dann neu und wiederholt den Vorgang einmal. Wer an `tx`
  arbeitet, lässt das bestehen: Ohne es ging jede Antwort bis zum Neuladen verloren.
- **(306)** Safari legt im privaten Fenster keine Dateien (`Blob`) in die Datenbank. „Beispieldaten anlegen“
  scheiterte dort an den Flaggen, mit „null“ als Grund (26.12.2026). Lehnt ein Browser sie ab, stehen in `media`
  die Bytes (`roh`), und `db.js` macht beim Lesen wieder `blob` daraus. Wer `media` an `all`, `get` und
  `lesenMehrere` vorbei liest, muss das selbst tun. Beispiele kommen in **einem** Zug, ganz oder gar nicht.

## Sicherung und Eingelesenes

- **(29)** Eine Sicherung wird geprüft, ehe sie etwas ersetzt (`core/sicherung.js`). Davor
  schreibt die App ungefragt eine Datei mit dem jetzigen Stand.
- **(219)** Alles von außen geht durch den Türsteher (`core/form.js`): Sicherung, Abgleich,
  Aussehen. `inForm(ablage, satz)` richtet falsche Felder einzeln und gibt Richtiges
  unverändert zurück (dieselbe Referenz). Ein neues Feld mit fester Form gehört in `FORMEN`.
  `test/form.test.js`. Größen: karten.md, 223.
- **(218)** Nichts über `fetch("data:…")`, die Sicherheitsregel sperrt es und beim
  Wiederherstellen fehlten still alle Bilder. Stattdessen `blobAusDatenUrl`. Neues immer an
  der gebauten App prüfen, der Entwicklungsserver kennt die Regel nicht.
- `core/tagessicherung.js` legt je Tag eine Kopie an, `core/notsicherung.js` schreibt alles in
  eine Datei, wenn die App nicht mehr steht.

## Abgleich

- **(42)** Zwei Uhren: `updatedAt` ist die Änderungszeit auf dem Gerät und entscheidet, welcher
  Stand gewinnt. `geaendert` stempelt der Server und entscheidet, was man schon geholt hat.
- **(215)** Je Feld, mit Ausgang (`core/abgleichlauf.js`, `core/feldzeit.js`,
  `core/abgleich.js`): Jede Änderung trägt je Feld ihre Zeit, je Feld gewinnt die jüngere.
  Passt `feldzeit.stand` nicht zu `updatedAt`, gilt `updatedAt` für alle Felder. „Hier
  gelöscht, dort danach bearbeitet“ lebt. Was hinausmuss, steht im `ausgang`, vermerkt im
  selben Zug wie die Änderung, abgehakt erst nach Annahme durch den Server. Alle vier Wochen
  vergleicht eine Inventur beide Seiten. Felder, die nur zusammen Sinn ergeben, bilden eine
  Gruppe. Jede Änderung muss `test/zweigeraete.test.js` bestehen, auch mit anderen `SAATEN`.
- **(234)** Was unterliegt, liegt 90 Tage in `ueberholt` und lässt sich unter Einstellungen,
  Daten zurückholen (`ui/einstellungen/Kopien.jsx`).
- **(148)** Noten werden je Leistung gemischt (`notenMischen`): Jede Leistung trägt
  `geaendert`, gelöschte stehen in `entfernt`. Leistungen nur über `leistungAnlegen`,
  `leistungAendern`, `leistungLoeschen` ändern, sonst fehlt der Stempel.
- **(216)** Lernstände folgen aus den Antworten: abrufen.md.
- **(217)** Stellen und Runden (`core/stellen.js`): zuerst sofort in `localStorage`, nach zwei
  Sekunden Ruhe in die Ablage `stellen`. Je Eintrag gilt der jüngere Stand als Ganzes. Wer nur
  öffnet, schreibt nichts (`gleicheStelle`). Hier liegt auch, welcher Vorschlag der Startseite
  weggetippt ist (`vorschlag:<name>`): Einstellungen gehen nicht mit dem Abgleich.
- **(246)** Der Stand des Abgleichs steht nicht im Bestand (`wolkeLesen`, `wolkeAbonnieren`): Jeder
  Schritt eines Laufs zeichnete sonst die ganze App neu, auch mitten in einer Berührung.
- **(152)** Er läuft auch beim Zurückkehren (`ZURUECK_NACH`) und alle `TAKT` (`core/abgleichtakt.js`).
  Wird während eines Laufs einer verlangt, folgt er gleich danach. Neu geladen wird nur, wenn
  etwas kam (`neuLadenNoetig`).
- **(235)** Geprüft wird gegen eine nachgebaute Cloud (`test/hilfen/cloud-nachbau.mjs`), in den
  Prüfungen und im Klicktest (`cloudAnschliessen`). Ihre Regeln entsprechen `wolke.sql`; wer
  dort etwas ändert, ändert den Nachbau mit.

## Laden beim Start

- **(243)** Ab `VERLAUF_SOFORT` Antworten kommt die Historie in zwei Teilen: erst fünf Wochen, gleich
  danach der Rest (`verlaufDa` im Bestand). 60.000 Antworten zu lesen dauert zwei Sekunden, die
  Startseite braucht davon Tage. Seiten, die mit allem rechnen, warten (`OHNE_VERLAUF` in `App.jsx`
  nennt die anderen); eine Bewertung und der Abgleich warten auch, denn der Termin rechnet mit
  jeder früheren Antwort. Wer auf der Startseite etwas Älteres zählt, zählt sonst zu wenig.
  Im Bestand wird nie an Ort und Stelle geändert: Die Zählung der neuen Karten von heute hängt
  am Verzeichnis der Lernstände (`eingefuehrtJeFach`).

## Konto und Anmeldung

- **(134)** Daten gehören einem Konto (`core/konto.js`): Das Gerät trägt `wolkeKonto`.
  Abgeglichen wird nur beim passenden Konto; sonst fragt die App (`kontoKlaeren`), wem sie
  gehören. Vorher gingen nach einem Kontowechsel fremde Daten ins neue Konto.
- **(282)** Beginnt ein anderes Konto auf dem Gerät neu, bleibt nichts, was zur Person gehört
  (`datenFuerKontowechselLeeren`): Karten, Punkte, Sprachmodell, Protokoll, angefangene Texte.
  Ein neuer Merker `kk:…` gilt von selbst als persönlich, Vorlieben der Anzeige stehen in
  `ANZEIGE_MERKER` (`core/konto.js`). Kopien im Gerät gehören einem Konto und zeigen sich nur
  ihm (`kopieSichtbar`); beim Wechsel wird keine gelöscht, und keine verdrängt die eines anderen.
  Kehrt das frühere Konto zurück, kommt sein Stand aus dieser Kopie wieder.
- **(283)** Schlüssel (Cloud, Sprachmodell, Kurzbefehl) stehen in keiner Kopie. Wer eine
  zurückholt, behält die heutigen.
- **(284)** In der Tabelle (CSV) beginnt keine Zelle mit = + - oder @, ein Tabellenprogramm
  rechnete sonst damit. `alsZelle` in `core/importer.js` stellt einen Vorsatz davor, jeder Leseweg
  nimmt ihn mit `ausZelle` genau einmal wieder weg. Ein neuer Leseweg braucht das auch
  (`test/tabelle.test.js`).
- **(22)** Verweise aus Supabase-Mails landen hinter dem `#`, wo auch die Seitenwege liegen.
  `main.jsx` erkennt eine Rückkehr vor dem ersten Zeichnen (`rueckkehrVerarbeiten`).
  Seitenwege beginnen immer mit `/`, eine Rückkehr nie.
- **(23)** `signOut()` ohne `scope` meldet auf allen Geräten ab. Abmelden heißt hier `local`.
- **(155)** Nur Eingeladene (`wolke.sql`): Ein Auslöser lässt nur Adressen aus
  `anchor_einladung` durch, das erste Konto wird Verwalter. Beide Tabellen sind für die App
  gesperrt, alles geht über Funktionen, die selbst prüfen. `test/wolke.test.js` prüft, dass
  jede `rpc("…")` der App in `wolke.sql` steht.
- **(156)** Konto löschen: erst die Vorprüfung, dann die Dateien über die
  Speicher-Schnittstelle, dann Konto und Zeilen per `on delete cascade`.
- **(157)** Ein Zugang aus einem Link wird immer bestätigt, mit der Adresse im Klartext
  (`zugangFrage`), auch wenn noch keiner eingetragen ist. Kam die Anmeldung aus einem Link und
  gehört das Gerät noch zu keinem Konto, fragt der erste Abgleich, ob es das eigene ist. Nicht
  gefragt wird, wer die Adresse am Gerät selbst eingegeben hat (`eingabeMerken`: anmelden, Konto
  anlegen, Passwort vergessen). Vor dieser Klärung geht nichts hinaus.
  `test/zugang.test.js`, `test-oberflaeche/wege/konto.mjs`.
- **(240)** Der zweite Faktor (`core/cloudkonto.js`) wird in der Datenbank geprüft: Ab Fassung 8
  gibt `wolke.sql` ohne Code nichts heraus (`anchor_faktor_ok`). Darum bietet die App ihn erst an,
  wenn `anchor_fassung` 8 meldet, und fragt vor jedem Abgleich danach: Die Datenbank meldet sonst
  keinen Fehler, sondern leere Listen, und der Abgleich sähe fertig aus.
- **(241)** Neue Passwörter ab zwölf Zeichen (`passwortMangel`); wer ein kürzeres hat, kommt weiter
  hinein. Das Passwort zu ändern meldet frisch an, also ohne zweiten Faktor: Der Code gehört dazu.
- Änderungen an der Datenbank kommen als neue Fassung von `wolke.sql`, die der Nutzer selbst
  ausführt. **(242)** Geprüft wird sie mit `npm run test:cloud` an einem echten Postgres
  (`test-cloud/`), auf GitHub vor jedem Veröffentlichen. Jede Tabelle und jede Funktion muss dort
  vorkommen, sonst schlägt die Prüfung an. Eine neue Bedingung kommt als `not valid`: Was schon da
  ist, bleibt gültig. Wer das Projekt verwaltet, hat keine Mengengrenze.
  Eine einzelne Zeile über 4 MB lehnt die Datenbank ab, und mit ihr die ganze Anfrage. Der Abgleich
  lässt solche Einträge darum hier und meldet sie (`EINTRAG_BYTES` in `abgleichlauf.js`).

## Sicherheit und Datenschutz

- **(154)** **Nie Daten ins Repo, das Projekt ist öffentlich.** Vor jedem Commit mit neuen
  Dateien `git status` lesen. Schlüssel (Cloud, Sprachmodell, Kurzbefehl, Push) liegen nur in
  eigenen Einträgen von `settings` und nie in `einstellungen`, denn die stehen in jeder
  Sicherungsdatei.
- **(159)** Der Wächter (`test/repo-datenschutz.test.js`) liest jede verfolgte Datei. Schlägt er
  an: nicht die Regel lockern, sondern die Datei. Beispiele mit kurzen, offensichtlich
  falschen Schlüsseln.
- **(153)** Die Sicherheitsregel (Content-Security-Policy) steht als Meta im gebauten
  `index.html` (`sicherheitsregel` in `vite.config.js`): Skripte nur von der eigenen Adresse,
  kein eval, keine Bilder aus dem Netz, unverschlüsselt nur zum eigenen Rechner. HTML aus Karten nur über KaTeX ohne `trust`, kein weiteres
  `dangerouslySetInnerHTML`.
- **(158)** Anchor läuft nicht eingebettet (`main.jsx`): `frame-ancestors` ginge nur als
  Kopfzeile, und die setzt GitHub Pages nicht.
- Offene Funde stehen nie in einer Datei dieses Repos, bis sie behoben sind.
