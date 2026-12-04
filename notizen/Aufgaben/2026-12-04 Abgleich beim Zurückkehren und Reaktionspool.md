# Abgleich beim Zurückkehren, Fehlerscan, Reaktionspool

Stand: 4.12.2026

## Auftrag

1. Den Vorrat der Reaktionsgleichung durch die 150 Aufgaben aus
   `Second Brain/07 Anhänge/reaktionsgleichungen-pool.json` ersetzen, Format
   der ersten elf beibehalten, Dubletten zu den elf entfernen.
2. Anchor auf Fehler durchsehen und das verbessern, was sich am meisten lohnt.

## Fehlerscan

- Regelverstöße gesucht (Browserfenster, Schreiben aus der Oberfläche,
  Zahlenfelder mit Komma, Zählen über alle Lernstände, harte Richtungen):
  nichts Neues. Die `type="number"`-Felder nehmen nur ganze Zahlen.
- Alle Seiten, die der Oberflächentest nicht aufruft (Auswertung, Fragen,
  Nachprüfung, Abrufen aller Fächer, ganzer Stapel, Fachseite, Suche,
  Quizlet, Thema, Aufgaben, Pretest, Feynman, Ordner …), mit Beispieldaten
  am Handy und am PC geöffnet: kein Absturz, nichts zu breit, keine
  Fehler in der Konsole.

## Was sich am meisten lohnte: der Abgleich holte nie von sich aus

Der Abgleich lief beim Start, 20 Sekunden nach einer Änderung und beim
Verlassen der App. Beim **Zurückkehren** lief er nicht. Eine App, die offen
bleibt — am PC den ganzen Tag, am iPhone aus dem Hintergrund geholt —, sah
also nichts von den anderen Geräten, bis man dort selbst etwas änderte oder
neu startete. Das erklärt auch einen Teil von „am Handy eingetragene Noten
fehlen am PC“.

Jetzt (`src/core/abgleichtakt.js`, `App.jsx`):

- beim Zurückkehren, wenn der letzte Abgleich mindestens 30 s her ist,
- alle 5 Minuten, solange die App sichtbar ist,
- wird während eines Laufs ein neuer verlangt, folgt er gleich danach,
- neu geladen wird nur, wenn etwas kam.

## Reaktionspool

Die Datei liegt im Vault auf dem PC; die Cloud-Sitzung kommt nicht daran
(der Rechner gibt für Cloud-Sitzungen keinen Ordner frei). Vorbereitet:

- Der Vorrat steht jetzt als reine Daten in `src/core/reaktionen-vorrat.js`.
- `node werkzeug/reaktionen-einlesen.mjs <pool.json>` zeigt den Bericht,
  mit `--schreiben` schreibt es die Datei neu: die elf bleiben, Dubletten zu
  ihnen und innerhalb des Pools fallen heraus (gleiche Stoffe links und
  rechts, egal in welcher Reihenfolge oder Schreibweise), Mangelhaftes
  ebenso, `thema` wird nicht übernommen. Genannt wird außerdem, welche der
  18 am 3.12. ergänzten Aufgaben im Pool fehlen.
