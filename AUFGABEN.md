# Aufgaben

Stand 25.12.2026. Grundlage sind die Funde des Suchtrupps (`funde/`), am heutigen Stand nachgeprüft.
Das meiste ist schon behoben und steht unten unter „Erledigt“. Funde zur Sicherheit stehen hier nicht.

Wirkung: 1 klein bis 5 groß. Risiko: ob deine Daten Schaden nehmen könnten, wenn etwas schiefgeht.

## Offen

### 1. Tägliche Sicherung in der Cloud packen
- **Was du davon merkst:** Heute nichts. In ein bis zwei Jahren lädt sonst jedes Gerät täglich rund 20 MB hoch, und irgendwann entsteht still keine neue Sicherung mehr.
- **Beleg:** `funde/6-code.md`, T1. 60.000 Antworten ergeben 23,5 MB, 14 Stück liegen gleichzeitig.
- **Wirkung 4 · Aufwand klein bis mittel · Risiko für Daten: ja**
- **Auftrag:** „Pack die tägliche Cloud-Sicherung vor dem Hochladen (rund ein Zehntel der Größe), räum alte vorher weg und zeig ein Scheitern unter ‚Kopien‘. Alte, ungepackte Sicherungen müssen lesbar bleiben.“

### 2. Fällig ab 4 Uhr statt auf die Minute
- **Was du davon merkst:** Gestern um 20 Uhr gelernt, heute um 16 Uhr fehlt die Karte noch und rutscht auf übermorgen.
- **Beleg:** `funde/3-lernlogik.md`, L6. In der Nachrechnung kam rund die Hälfte der Karten mit einem Tag Abstand erst nach zwei Tagen. Mit „ab 4 Uhr“ keine mehr, bei kaum mehr Abrufen.
- **Wirkung 3 · Aufwand klein · Risiko für Daten: nein**
- **Auftrag:** „Karten mit einem Abstand ab einem Tag gelten ab 4 Uhr ihres Tages als fällig. Die kurzen Lernschritte bleiben minutengenau. Zählungen, Kurzbefehl und Push gehen mit.“

### 3. Ein Stapel darf nicht mehr neue Karten geben als sein Fach
- **Was du davon merkst:** Bei „Heute dran“ steht bei drei Stapeln je 10, zusammen 30, obwohl das Fach 10 erlaubt. Und liegt ein Fach weit zurück, gibt ein einzelner Stapel trotzdem Neues.
- **Beleg:** `funde/4-zahlen.md`, Z3.
- **Wirkung 3 · Aufwand mittel · Risiko für Daten: nein**
- **Auftrag:** „Miss Rückstand und Tageslimit immer am ganzen Fach. Achtung: Vor einer Klausur muss ihr neuer Stoff weiter kommen, auch im Rückstand.“

### 4. Lange Formeln am Handy ganz zeigen
- **Was du davon merkst:** Rechts fehlt ein Stück, und nichts weist darauf hin. In den Karteikarten kommt man nicht heran.
- **Beleg:** `funde/5-bedienung.md`, U1, mit Bildern.
- **Wirkung 3 · Aufwand mittel · Risiko für Daten: nein**
- **Auftrag:** „Eine Formel, die breiter ist als der Platz, wird kleiner gesetzt; reicht das nicht, zeigt der Rand, dass es weitergeht.“

### 5. Inf und IT zusammenlegen
- **Was du davon merkst:** Zwei Fächer werden eines, samt Stapeln, Punkten und Klausuren.
- **Beleg:** Dein Wunsch (C5). Zu etwa vier Fünfteln gebaut, im Zweig `bau/zusammen`. Bei 1.800 Zufallsläufen mit zwei Geräten kam einmal eine gelöschte Klausur wieder.
- **Wirkung 3 · Aufwand mittel · Risiko für Daten: ja**
- **Auftrag:** „Mach C5 aus `bau/zusammen` fertig, auf dem Stand von main. Erst veröffentlichen, wenn 3.000 Zufallsläufe ohne Fehler sind.“

### 6. Startseite nach dem Bewerten flott halten
- **Was du davon merkst:** Erst mit sehr vielen Antworten: Nach dem Bewerten hakt es am älteren Handy rund eine Drittelsekunde.
- **Beleg:** `funde/6-code.md`, T4, gemessen.
- **Wirkung 2 · Aufwand mittel · Risiko für Daten: nein**
- **Auftrag:** „Während auf der Startseite eine Runde läuft, ruhen die verborgenen Seiten, und die Zählungen über alle Antworten werden nur ergänzt statt neu gerechnet.“

### 7. Tägliche Kopie auf dem Gerät leichter anlegen
- **Was du davon merkst:** Bei großem Bestand steht die App einmal am Tag kurz nach dem Öffnen eine Sekunde still.
- **Beleg:** `funde/6-code.md`, T5. Ist der Speicher voll, versucht sie es außerdem bei jedem Abgleich neu.
- **Wirkung 2 · Aufwand klein · Risiko für Daten: nein**
- **Auftrag:** „Beim Aufräumen der Kopien nur Kennung und Zeit lesen, und die Kopie in einer Ruhepause anlegen.“

### 8. Bei Rückstau sagen, wie lange es dauert
- **Was du davon merkst:** Vorn steht „40“. Bei sehr vielen Karten auf einmal braucht das Aufholen so Monate.
- **Beleg:** `funde/3-lernlogik.md`, L4, in der Nachprüfung kleiner geworden.
- **Wirkung 2 · Aufwand klein · Risiko für Daten: nein**
- **Auftrag:** „Wird der Rückstand mit der Tagesmenge nicht kleiner, sagt ein Satz das und nennt die Zahl, mit der er kleiner würde.“

### 9. Angebote bei „Nichts fällig“ gelten dem Stapel
- **Was du davon merkst:** „10 neue Karten“ auf einer Stapelseite holt sie aus dem ganzen Fach.
- **Beleg:** `funde/4-zahlen.md`, Z4, zweiter Teil (gelesen, nicht geklickt).
- **Wirkung 2 · Aufwand klein · Risiko für Daten: nein**
- **Auftrag:** „Die Angebote nach einer Runde aus einem Stapel bleiben in diesem Stapel.“

### 10. Tageslimit und Tagesmenge auf allen Geräten gleich
- **Was du davon merkst:** Stellst du das gemeinsame Limit am iPhone um, rechnet der PC weiter mit dem alten und zeigt andere Zahlen.
- **Beleg:** Einstellungen gehen nicht mit dem Abgleich (`einstellungen` liegt nur im Gerät).
- **Wirkung 2 · Aufwand mittel · Risiko für Daten: nein**
- **Auftrag:** „Alles, wovon ‚fällig‘ und ‚neu‘ abhängen, geht mit dem Abgleich. Aussehen und Schlüssel bleiben im Gerät.“

### 11. Kleinigkeiten in einem Rutsch
- „Nur bis zur Klausur“ nennt einen Termin nach der Klausur. „Komme nicht drauf“ bricht auf schmalen Handys mit großer Schrift um. Eine Sicherungsdatei von vor dem 9.12. behält ihre alte Kartenform (D7).
- **Wirkung 1 · Aufwand klein · Risiko für Daten: nein**
- **Auftrag:** „Erledige Aufgabe 11 aus AUFGABEN.md.“

### 12. Klausuren, solange ein Gerät noch die alte Fassung hat
- **Was du davon merkst:** Änderst du am iPhone und am PC Klausuren desselben Fachs und eines der beiden hat das Update noch nicht, fehlt dort die neue Klausur so lange, und der Abgleich schickt das Fach immer wieder hin und her. Verloren geht nichts, nach dem Update ist es vorbei.
- **Beleg:** Schnelle Durchsicht vom 25.12., nachgestellt: 1139 von 4000 Zufallsabläufen kamen nicht zur Ruhe, mit der Behebung keiner. Zwischen zwei neuen Fassungen kommt es nie vor.
- **Wirkung 2 · Aufwand klein · Risiko für Daten: ja**
- **Auftrag:** „Weicht die gemischte Klausurliste in `abgleich.js` von beiden Seiten ab, gilt sie als neue Änderung mit eigener Feldzeit.“

### 13. Gelöschte Klausur, wenn die Uhr nachgeht
- **Was du davon merkst:** Geht die Uhr eines Geräts nach und du löschst dort eine Klausur gleich nach dem Eintragen am anderen, kommt sie zurück.
- **Beleg:** Dieselbe Durchsicht, mit zehn Sekunden Unterschied nachgestellt (`klausurenGestempelt`). Beim Löschen von Punkten steht dieselbe Rechnung.
- **Wirkung 1 · Aufwand klein · Risiko für Daten: ja**
- **Auftrag:** „Der Zeitpunkt des Löschens liegt nie vor dem letzten Stand der gelöschten Klausur, ebenso bei den Punkten.“

## Heute noch

Nichts drängt. Lade Anchor nach dem Update an beiden Geräten einmal neu, dann betrifft dich Aufgabe 12 nicht. Wenn du eine herausgreifst, dann Aufgabe 2: klein und jeden Tag zu merken. Aufgabe 1 hat Zeit bis zum Sommer.

## Neue Ideen

Keine. Was der Suchtrupp vorschlug, machte das Abrufen leichter statt öfter.

## Weglassen (nur Vorschläge, nichts davon geschieht ohne dein Ja)

Ausführlich in `funde/8-streicher.md`.

1. **Den versteckten Tutor ganz entfernen.** Er ist seit dem 19.11. aus dem Menü.
2. **„Reihenfolge mischen“ im Stapelmenü.** Es überschreibt deine Reihenfolge ohne Rückgängig.
3. **Die elf Schalter „Lernregeln“ und „Was dir hilft“.** Die Regeln selbst bleiben alle an.
4. **Push-Erinnerung.** Kurzbefehle und Kalender bleiben. Vorher: Benutzt du Push?
5. **Meteor und Buchstabieren.** Kaum oder nie benutzt.

## Erledigt am 25.12.2026

- Vor der Klausur kommt ihr neuer Stoff zuerst, nicht nur öfter (L1).
- Der Endspurt geht nach und nach durch alles und ist über den Vorschlag erreichbar (L2, L3).
- „Reicht die Zeit?“ zählt nur den Klausurstoff und rechnet mit deinem Tageslimit (L5).
- „Planer anpassen“ empfiehlt nur noch, was über dem Zufall liegt (L7).
- „Beide Richtungen abfragen“ am Fach wirkt wirklich (Z1).
- „Morgen warten …“ zählt neue Karten mit (Z2). Knöpfe und „Antworten“ heißen, was sie tun (Z4, Z5).
- Klausuren von zwei Geräten mischen sich einzeln, eine zurückgeholte Kopie verdoppelt keine Punkte (D2, D3).
- Bricht der Abgleich ab, zeigt die App trotzdem, was schon angekommen ist (D4). Notsicherung und Texte zum Ersetzen stimmen (D5, D6).
- Bei schlechtem Netz bleibt die alte Fassung heil, und jede neue lädt weniger (T2, T3).
- Enter und Escape gehören dem Knopf und dem Menü (U2, U4), „Punkte eintragen“ und „Erstes Fach anlegen“ führen direkt hin (U3, U5), Vorleser lesen Formeln (U6).

## Verworfen

Was die Nachprüfung widerlegte oder nicht belegen konnte, steht mit Begründung in `funde/7-zweifler.md`.
