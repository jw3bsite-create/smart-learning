# Zweifler (Agent 7): Nachprüfung aller Funde

Stand 24.12.2026. Jeder Fund wurde an unverändertem Quelltext neu geprüft, mit eigenen Skripten (Arbeitskopie `kopie/zweifler/zweifel/`, nicht dauerhaft). Funde zur Sicherheit stehen in einer eigenen Datei außerhalb von Git.

Urteile: **bestätigt**, **bestätigt, aber kleiner**, **widerlegt**, **nicht belegbar**.

## Daten

### D1 Uhr geht vor: bestätigt, aber viel kleiner
Der Beleg des Finders stimmt nicht: Sein Browser-Skript setzt nur `last_review` in die Zukunft und lässt den Termin in der Vergangenheit stehen. Diesen Zustand gibt es nicht, denn wer mit falscher Uhr antwortet, bekommt auch den Termin dahinter. Eigene Prüfung (`d1-browser.mjs`): fünf Karten in der App mit einer zwei Tage vorgehenden Uhr beantwortet, dann die Uhr richtig gestellt: Startseite und Abrufen (alles und je Fach) laufen normal weiter. Der Fehler von ts-fsrs selbst ist echt, trifft aber nur Runden, die auch nicht Fälliges zeigen: „ganzer Stapel“, Endspurt und „vorab üben“ (`d1.mjs`: gewöhnliche Runde 0 Abstürze, die drei anderen alle betroffenen Karten). Nötig ist eine Uhr, die um mindestens einen Kalendertag nach Weltzeit vorging; Mitternacht und Zeitumstellung allein lösen nichts aus, weil Zeiten in Weltzeit liegen.
**Wirkung 1** (statt 4) · Aufwand klein · Risiko für Daten: nein. **Besser beheben:** nicht „mindestens `last_review`“ als Zeit nehmen, das würde den falschen Zeitpunkt fortschreiben (Uhr ein Jahr voraus: nächster Termin in einem Jahr), sondern `last_review` auf „jetzt“ begrenzen. Wer L6 umsetzt, sollte das vorher tun, weil dann auch Karten mit späterem Termin am selben Tag in die gewöhnliche Runde kommen.

### D2 Klausuren von zwei Geräten: bestätigt, aber kleiner
Nachgestellt (`d234.test.js`): Beide Geräte tragen im **selben Fach** eine Klausur ein, ohne Abgleich dazwischen: Es bleibt nur die spätere. In verschiedenen Fächern bleiben beide, und mit einem Abgleich dazwischen auch. Online ist das Fenster höchstens gut fünf Minuten (20 Sekunden bis zum Schicken, Takt 5 Minuten); lang wird es, wenn ein Gerät ohne Netz ist. „Ohne Spur“ stimmt nur für die Anzeige: Die verlorene Liste liegt 90 Tage in `ueberholt`, `unterlegen.js:22` zeigt sie nicht, weil sie kein Text ist.
**Wirkung 3** (statt 4) · Aufwand mittel (nur anzeigen: klein) · Risiko für Daten: ja. **Fallstrick:** Beim Mischen je Eintrag braucht Gelöschtes einen Vermerk wie bei den Punkten, sonst kommen gelöschte Klausuren vom anderen Gerät zurück. Billiger erster Schritt: Klausuren und Fassungen unter „Überschriebene Änderungen“ zeigen.

### D3 Punkte aus einer Sicherung zurückholen: bestätigt, etwas kleiner
Nachgestellt mit Tagen dazwischen, mit einem und mit zwei Geräten: Datei mit 11 und 5, danach 11 gelöscht und 8 eingetragen, dann „Alles ersetzen“: sofort 11 und 5, nach dem nächsten Abgleich 5 und 8. Ursache wie beschrieben (`notenMischen` in `abgleich.js`, `planErsetzen` stempelt nur den Satz). Kleiner, weil es beim Löschen schon „Rückgängig“ gibt (`leistungZurueck` vergibt genau deshalb eine neue Kennung) und Punkte schnell wieder eingetippt sind.
**Wirkung 3** (statt 4) · Aufwand klein · Risiko für Daten: ja. Der Vorschlag passt.

### D4 Abbruch nach dem Holen: bestätigt
Nachgestellt: Klausur vom PC geholt, Hochladen scheitert: gespeichert ist sie, angezeigt nicht; der nächste geglückte Abgleich meldet „0 geholt“ und zeigt sie weiter nicht. Legt das Handy dann selbst eine Klausur an, ist die vom PC überschrieben. Am iPhone ist das ein Alltagsfall, denn beim Verlassen der App läuft jedes Mal ein Abgleich, den iOS mittendrin anhält.
**Wirkung 3** · Aufwand klein · Risiko für Daten: ja. Der Vorschlag passt; verschärft D2 und sollte vor D2 behoben werden.

### D5 Notsicherung mit leerem Teil: bestätigt, aber kleiner
Im Quelltext eindeutig (`notsicherung.js:19`); das Skript des Finders brach bei mir vorher ab, das Urteil beruht auf dem Lesen. Es braucht aber eine Datenbank, die genau eine Ablage nicht hergibt, dazu eine Notsicherung und „Alles ersetzen“. Vor dem Ersetzen steht „… Stapel, 0 Karten“ da, und es entstehen vorher von selbst eine Datei und eine Kopie im Gerät.
**Wirkung 1** (statt 3) · Aufwand klein · Risiko für Daten: ja, im Sonderfall. Feld weglassen genügt, aber nicht bei `stapel` und `karten`: Fehlen sie, lehnt `pruefeSicherung` die Datei ab. Dort besser ablehnen lassen und den Grund nennen.

### D6 „Kommt in den Papierkorb“ stimmt nicht für Antworten und Punkte: bestätigt
Gelesen: `planErsetzen` markiert auch Antworten, Punkte und Erklärungen als gelöscht, `papierkorbLesen` zeigt nur Ordner, Stapel und Karten. Drei Stellen sagen das Falsche: `Kopien.jsx` (Rückfrage), `Daten.jsx` (Dialog „Alles ersetzen“ und die Meldung danach). Retten lässt sich alles über die Kopie „vor dem Ersetzen“.
**Wirkung 2** · Aufwand klein (nur Text) · Risiko für Daten: ja, ohne Eingriff in Daten zu beheben.

### D7 Alte Sicherungsdatei behält die alte Kartenform: bestätigt
Nur gelesen: `ausSicherung` ruft keine Umstellung aus `migrationen.js` auf; das betrifft nur Dateien von vor dem 9.12.
**Wirkung 1** · Aufwand klein · Risiko für Daten: nein. Kein Vorrang.

## Lernlogik

Hinweis zur Güte: L1 und L5 sind mit eigenen Skripten nachgerechnet. L4 und L6 laufen mit eigenem Bestand (770 Karten, 850 Abfragen, 10 Fächer), aber mit dem erfundenen Gedächtnis des Finders; L7 mit seinem Skript und anderen Zufallskeimen. L2, L3 und L8 sind nur im Quelltext geprüft.

### L1 Klausurstoff kommt nicht zuerst: bestätigt, aber kleiner
Eigene Rechnung (`l1.mjs`, 20 Läufe): 60 Klausurkarten, 240 andere, 7 Tage: im Mittel 29 nie gesehen (24 bis 37); 100 und 100 bei 10 Tagen: 14 (10 bis 18). Das gilt aber nur, wer über „alles“ oder das ganze Fach lernt. Wer die Klausurkarte unter „Weitermachen“ antippt, landet in einer Runde nur mit diesem Stoff: In denselben Fällen bleibt dann keine ungesehen. Ab 14 Tagen Vorlauf trat der Fehler in meinen Fällen gar nicht auf.
**Wirkung 3** (statt 5) · Aufwand klein bis mittel · Risiko für Daten: nein. **Fallstrick:** Hängt mit Z3 zusammen. Dass eine Runde nur mit Klausurstapeln auch im Rückstau neue Karten bringt, liegt genau an der Zählung, die Z3 ändern will. Wer Z3 allein behebt, sperrt vor der Klausur auch diesen Weg. Beide zusammen entscheiden.

### L2 Endspurt zeigt immer dieselben 40: bestätigt (Quelltext)
`baueCramSitzung` ordnet nach Festigkeit und nimmt die ersten 40, ohne Zufall; der Endspurt ändert die Festigkeit nicht. Also kommt jedes Mal dieselbe Auswahl, obwohl daneben „geht den ganzen Stoff durch“ steht. Betrifft nur Klausuren mit mehr als 40 Abfragen. Einen anderen Weg durch alles gibt es: „ganzer Stapel“.
**Wirkung 3** (statt 4) · Aufwand klein · Risiko für Daten: nein. Mit L3 zusammen beheben, einzeln bringt es wenig.

### L3 Endspurt schwer zu finden: bestätigt (Quelltext)
`vorschlaege.js` führt nach `/abrufen/<fach>`, also in eine gewöhnliche Runde. Der Knopf steht nur in `NichtsFaellig.jsx`, und die erscheint nur ohne Aufgaben. Vorgeschlagen wird ab 7 Tagen, angeboten ab 5. Nicht im Browser geklickt.
**Wirkung 3** (statt 4) · Aufwand klein · Risiko für Daten: nein.

### L4 Tagesmenge bei Rückstau: bestätigt, aber kleiner
Mit 770 statt 1.200 Karten (`l4.mjs`): Kommen die Karten nach und nach dazu, ist der Rückstand am Ende mit „nur heute“ gleich groß wie mit „alles“ (15/14, 23/23, 13/15), ungesehen bleibt nichts. Sind alle 770 von Anfang an da, hält der Rückstand mit „nur heute“ rund zwei bis drei Monate länger an (über 100 Abfragen statt meist unter 60), geht aber in allen vier Läufen zurück. „Holt ihn oft nie auf“ stimmt für diesen Bestand nicht. Die Portion ist so entschieden (Regel 190 f7), einstellbar, und nach der Portion steht „… sind noch fällig“ da.
**Wirkung 2** (statt 4) · Aufwand mittel · Risiko für Daten: nein. Höchstens ein Satz, keine neue Rechnung ohne Entscheidung des Nutzers.

### L5 „Reicht die Zeit?“ rechnet falsch: bestätigt
Beide Sätze selbst erzeugt (`l5.mjs`): „20 Karten am Tag, dann steht bis dahin alles“ bei Grenze 15, und „300 Karten in 7 Tagen … geht sich nicht aus“, obwohl nur 60 zur Klausur gehören. Zu sehen im Fach unter Klausuren (`Klausuren.jsx:113`). Der zweite Fall ist der schlimmere, weil er zum Streichen von Stoff rät.
**Wirkung 3** · Aufwand klein · Risiko für Daten: nein. Der Vorschlag passt.

### L6 Fällig auf die Uhrzeit genau: bestätigt, eher größer als beschrieben
Mit 770 Karten (`l6.mjs`) kommen 57 bis 58 % der Karten mit einem Tag Abstand erst später, bei fast fester Lernzeit (16 Uhr, zwölf Minuten Spielraum) immer noch 50 %. Mit „fällig ab 4 Uhr“: 0 %, Rückstand im Mittel 6 bis 7 statt 20 bis 25, behalten rund ein Prozentpunkt mehr, kaum mehr Abrufe. In den Regeln ist diese Folge nicht entschieden.
**Wirkung 3** · Aufwand mittel (statt klein) · Risiko für Daten: nein. **Zwei Fallstricke:** FSRS zählt Tage nach Weltzeit. Wer nachts um 1:30 lernt und am selben Kalendertag um 16 Uhr wieder, bekäme null Tage Abstand, und die Festigkeit wächst gar nicht (gemessen 19,9 auf 19,9 statt 24,0). Außerdem vergleichen `vorgezogen` (`bruecke.js`) und andere Stellen den Termin selbst mit der Uhr; sie müssen dieselbe Regel nehmen, sonst zählt eine fällige Karte als Übung. Ratsam ist, D1 vorher zu beheben.

### L7 „Planer anpassen“ empfiehlt Schlechteres: bestätigt, wahrscheinlich kleiner
Mit anderen Keimen: Stimmen die Vorgaben, wurde in 13 von 30 (300 Wiederholungen) und 11 von 30 Fällen (1.000) empfohlen, jedes Mal zu Unrecht. Vergisst der Lernende wirklich anders, war die Empfehlung bei 300 in 6 von 15 Fällen schlechter. Der Schaden ist aber gering: Die Vorhersage wird im Mittel um 0,6 bis 0,8 % schlechter, und übernommen wird nur per Knopf. Nicht mehr gemessen: wie stark sich dadurch die Abstände ändern.
**Wirkung 2** (statt 3, vorläufig) · Aufwand klein · Risiko für Daten: nein.

### L8 Abzug fürs Überschätzen fehlt auf den Knöpfen: bestätigt (Quelltext)
`vorschau` in `fsrs.js` kennt keinen Aufschlag, `bewerteKarte` rechnet mit ihm, `lauf.js` gibt keinen mit. Gleiche Wirkung wie B1 (Knopf und gespeicherter Wert verschieden), aber eigene Ursache: B1 allein behebt es nicht.
**Wirkung 2** · Aufwand klein · Risiko für Daten: nein. In einem Zug mit B1.

## Stand: unterbrochen

Auf Bitte angehalten. Noch **ohne Urteil**: Z1 bis Z8, U1 bis U7, T1 bis T5, S1 und S2, dazu alle Nachträge in den Dateien 1 und 2. Die Rangfolge und die Liste „Verworfen“ folgen erst, wenn alles geprüft ist. Bisher ist kein Fund ganz verworfen; bei D1 ist die Hauptaussage (Startseite und Abrufen lassen sich nicht öffnen) widerlegt.
