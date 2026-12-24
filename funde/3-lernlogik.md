# Suchtrupp 3: Lernlogik (rechnet der Wiederholungsplan richtig?)

## Ergebnis in Kürze

Die Terminrechnung selbst arbeitet ordentlich. Die Schwächen liegen darum herum: vor Klausuren, beim Rückstau und bei der Uhrzeit.

**Simulation:** 120 Tage, 6 Fächer, 1.200 Karten (1.350 Abfragen), die nach und nach dazukommen, echter Code aus `src/core`, je 5 Zufallskeime, höchstens rund 150 Abrufe am Tag. Das Erinnern ist erfunden (FSRS-Vergessenskurve mit Streuung je Karte), die Zahlen taugen zum Vergleichen, nicht als Vorhersage. Ziel beim Behalten sind 90 %.

| Schüler | macht | Rückstand Mittel / Höchststand / Ende | Abrufe je Lerntag | behalten | nie gesehen (von 1.350) |
|---|---|---|---|---|---|
| fleißig (jeden Tag) | alles Angezeigte | 36 / 81 / 31 | 103 | 86 % | 0 |
| lückenhaft (jeder 3. Tag fehlt) | nur, was die App als „heute“ zeigt | 136 / 306 / 231 | 92 | 83 % | 359 |
| lückenhaft | alles Fällige | 69 / 245 / 32 | 142 | 86 % | 0 |
| 2 Wochen Pause | nur „heute“ | 128 / 463 / 165 | 101 | 85 % | 46 |
| 2 Wochen Pause | alles Fällige | 76 / 463 / 34 | 113 | 86 % | 0 |

„Rückstand“ sind Abfragen, die seit einem früheren Lerntag fällig sind. Nach der Pause liegt er wieder unter 20: mit „alles“ nach im Mittel 12 Tagen (4 bis 21), mit „nur heute“ nach 21 bis 43 Tagen oder in 2 von 5 Läufen gar nicht (53 Tage beobachtet). Eine Karte kommt in 120 Tagen im Mittelfeld 7-mal, jede zehnte öfter als 17-mal, die häufigste etwa 40-mal. Rund 1 % der Abfragen wird stillgelegt.

**Klausur gegen andere Fächer:** Kein Verdrängen. Der Anteil des Klausurfachs an den Abrufen der letzten 30 Tage bleibt bei 18 bis 19 %, ob keine, eine oder zwei Klausuren (3 Tage auseinander) eingetragen sind. Das Problem liegt im Klausurfach selbst (L1 bis L3).

**Nachstellen:** Skripte in der Kopie unter `sim/` (`welt.mjs`, `tage.mjs`, `zusammen.mjs`, `klausur.mjs`, `takt.mjs`, `echt.mjs`, `weiter.mjs`, `opt.mjs`, `klein.mjs`), Kopie: `/tmp/claude-0/s/767468137650/scratchpad/kopie/lernlogik`.

## Soll und Ist an den echten Daten

Persönliche Zahlen, darum nicht hier. Allgemein gilt: Eigene FSRS-Werte lohnen sich erst ab etwa 1.000 Wiederholungen an späteren Tagen (L7).

## Funde

### L1 Vor einer Klausur kommt der Klausurstoff nicht zuerst dran, ein Teil erscheint bis zum Termin nie
- **Was man davon merkt:** Du trägst eine Klausur ein, lernst jeden Tag alles, und am Klausurtag hast du manche Klausurkarten noch nie gesehen, obwohl genug Tage gewesen wären.
- **Beleg:** Neue Karten werden je Fach zufällig gezogen, der Klausurstoff zählt dabei höchstens doppelt (`src/core/warteschlange.js`, `ziehen`, und `klausuren.js`, `klausurGewicht`). 60 Klausurkarten, 240 andere, 7 Tage mit 15 neuen: 105 Plätze, trotzdem nie gesehen 22 bis 34 der 60 (10 Keime). 100 Klausurkarten, 100 andere, 10 Tage: 11 bis 17 nie gesehen. Bei 30 Tagen Vorlauf im selben Versuch keine. Dazu: Hat das Fach 20 oder mehr überfällige Abfragen, gibt es gar keine neuen Karten, auch nicht vor der Klausur (`warteschlange.js`, `frei`). `sim/klausur.mjs`.
- **Wirkung:** 5 · **Aufwand:** mittel · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Unter den neuen Karten eines Fachs zuerst die der nächsten Klausur ziehen (die Auswahl bleibt beim Plan, Regel 7), und die Rückstau-Sperre für sie nicht anwenden oder sichtbar darauf hinweisen. Erledigt, wenn im Versuch oben keine Klausurkarte ungesehen bleibt.

### L2 Der Endspurt zeigt immer dieselben 40 Karten
- **Was man davon merkt:** „Der Endspurt geht den ganzen Stoff durch“, steht da. Wer ihn zweimal oder fünfmal startet, bekommt jedes Mal dieselben 40 Karten in derselben Reihenfolge. Der Rest kommt nie.
- **Beleg:** `src/core/warteschlange.js`, `baueCramSitzung`: nach Festigkeit sortiert, die ersten 40, kein Mischen; der Endspurt ändert die Festigkeit nicht (`rundenbau.js`, `ENDSPURT_UMFANG`). 200 Karten, fünf Durchläufe: 40 verschiedene Karten, alle Läufe gleich (`sim/klausur.mjs`).
- **Wirkung:** 4 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Im Endspurt schon gezeigte Karten (die Antworten tragen `cram`) hinten anstellen. Erledigt, wenn fünf Durchläufe 200 verschiedene Karten bringen.

### L3 Den Endspurt findet man meist nicht
- **Was man davon merkt:** Vor der Klausur schlägt die Startseite „Endspurt … Geh den ganzen Stoff einmal durch“ vor. Ein Tipp öffnet aber die gewöhnliche Runde. Den echten Endspurt gibt es nur, wenn im Fach gerade gar nichts fällig ist.
- **Beleg:** `src/core/vorschlaege.js:47-52` führt nach `/abrufen/<fach>`. Der Knopf „Endspurt“ steht nur in `ui/abrufen/NichtsFaellig.jsx`, und die erscheint nur ohne Aufgaben (`modes/Abrufen.jsx:47`). Außerdem wird ab 7 Tagen vorgeschlagen (`ENDSPURT_TAGE`), angeboten erst ab 5 (`CRAM_AB_TAGEN`). Im Quelltext verfolgt, nicht im Browser geklickt.
- **Wirkung:** 4 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Ab derselben Tageszahl einen Weg anbieten, der wirklich den Endspurt startet, auch wenn noch etwas fällig ist. Erledigt, wenn der Vorschlag in einer Runde mit „Endspurt, ändert keine Termine“ landet.

### L4 Wer beim Rückstau nur die angezeigte Tagesmenge macht, holt ihn oft nie auf
- **Was man davon merkt:** Bei Rückstau steht vorn „40“. Du machst die 40 und denkst, so wird es weniger. Bei vielen Karten kommt aber jeden Tag mehr als 40 dazu.
- **Beleg:** Tagesmenge fest 40 (`src/core/flow.js`, `TAGESPORTION`, einstellbar), unabhängig davon, wie viel täglich fällig wird; in der Simulation rund 100 am Tag. Lückenhafter Schüler, nur „heute“: Rückstand am Ende 231 statt 32, 359 von 1.350 Abfragen nie gesehen statt 0, behalten 83 statt 86 % (`sim/tage.mjs`, Vergleich 0 gegen 1 beim dritten Wert). Die Portion selbst ist gewollt (Regel 190 f7); dass sie bei großem Bestand nicht reicht, steht dort nicht.
- **Wirkung:** 4 · **Aufwand:** mittel · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Die Portion an die übliche Tagesmenge anpassen (etwa mindestens das, was im Schnitt täglich fällig wird) oder ehrlich dazusagen, dass der Rest so nicht kleiner wird. Erledigt, wenn der Rückstand im Versuch auch mit „nur heute“ sinkt oder der Satz dasteht.

### L5 „Reicht die Zeit?“ bei Klausuren rechnet falsch
- **Was man davon merkt:** Die Fachseite sagt „20 Karten am Tag, dann steht bis dahin alles“. Anchor gibt aber höchstens 15 neue am Tag, es kann also nicht aufgehen. Und gerechnet wird mit dem ganzen Fach, auch wenn die Klausur nur einen Teil betrifft: Es kann „geht sich nicht aus“ heißen, obwohl der Klausurstoff leicht zu schaffen wäre.
- **Beleg:** `src/core/warteschlange.js`, `pensumPruefen`: zählt `fachZaehlung` des ganzen Fachs, Grenze fest 30, das Tageslimit kommt nicht vor. Versuch: 200 neue Karten, 10 Tage, Limit 15: Text „20 Karten am Tag …“, eingeführt werden 150. 60 Klausurkarten in 300, 7 Tage: „300 Karten in 7 Tagen … geht sich nicht aus“ (`sim/klausur.mjs`).
- **Wirkung:** 3 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Nur die Stapel der nächsten Klausur zählen und mit dem Tageslimit vergleichen. Erledigt, wenn die beiden Versuche stimmige Sätze ergeben.

### L6 Fällig wird auf die Uhrzeit genau, darum rutschen Karten oft einen Tag weiter
- **Was man davon merkt:** Du lernst gestern um 20 Uhr, heute um 16 Uhr. Eine Karte, die „morgen“ wiederkommen sollte, fehlt noch. Kommst du abends nicht wieder, siehst du sie erst übermorgen, und dann gilt sie als Rückstand. Auch „morgen warten sechs“ stimmt dann nicht.
- **Beleg:** Termine sind „jetzt plus volle Tage“ (`src/core/fsrs.js`, `istFaellig`: `due <= jetzt`). Nachgestellt: fällig 6.1. um 20:10, am 6.1. um 16:00 zeigt Anchor 0, um 23:00 1 (`sim/klein.mjs`). Fleißiger Schüler mit wechselnder Lernzeit zwischen 17 und 1 Uhr: 53 % der Karten mit Abstand 1 Tag kommen erst nach 2 oder mehr Tagen. Gegenprobe mit „fällig ab 4 Uhr des Tages“: 0 %, Rückstand im Mittel 10 statt 36, behalten 88 statt 86 %, kaum mehr Abrufe (105 statt 103). Regel 135 nennt, dass Karten im Lauf des Tages fällig werden; diese Folge steht dort nicht. Deine Entscheidung.
- **Wirkung:** 3 · **Aufwand:** klein · **Risiko für Daten:** nein (nur die Abfrage „fällig?“, gespeicherte Termine bleiben)
- **Vorschlag zur Behebung:** Bei Abständen ab einem Tag alles als fällig zählen, was bis zum nächsten Lerntagbeginn (4 Uhr) fällig wird; die kurzen Lernschritte bleiben minutengenau.

### L7 „Planer anpassen“ empfiehlt oft Werte, die schlechter sind
- **Was man davon merkt:** Die Auswertung sagt „deine Antworten um 2 % besser voraus“ und bietet „Übernehmen“ an, obwohl die neuen Werte in Wahrheit schlechter treffen.
- **Beleg:** `src/core/optimierer.js`: ab 300 Wiederholungen, empfohlen bei jeder noch so kleinen Verbesserung auf rund 60 Prüfabfragen (`empfohlen`). Versuch mit je 100 erfundenen Verläufen, in denen die Vorgaben stimmen: empfohlen in 35 bis 40 Fällen, egal ob 300 oder 2.000 Wiederholungen, und jede dieser Empfehlungen war an 20.000 frischen Abfragen schlechter. Wenn der Lernende wirklich anders vergisst: bei 300 war etwa die Hälfte der Empfehlungen schlechter (24 von 51), bei 600 noch 8 von 53, bei 1.000 3 von 54 (`sim/opt.mjs`).
- **Wirkung:** 3 · **Aufwand:** klein · **Risiko für Daten:** nein (Lernstände werden nicht umgerechnet, künftige Termine ändern sich)
- **Vorschlag zur Behebung:** Erst ab etwa 1.000 Wiederholungen empfehlen und nur, wenn die Verbesserung deutlich über dem Zufall liegt (zum Beispiel mehrfach verschieden geteilt prüfen). Erledigt, wenn im Versuch mit stimmenden Vorgaben höchstens wenige von 100 empfohlen werden.

### L8 Auf den Bewertungsknöpfen fehlt der Abzug fürs Überschätzen
- **Was man davon merkt:** Bei Karten, bei denen du öfter „Sicher“ gesagt hast und falsch lagst, steht auf „Gut“ zum Beispiel 13 Tage, gespeichert werden 9. Das bleibt auch dann so, wenn der bekannte Würfelfehler (B1) behoben ist.
- **Beleg:** `src/core/fsrs.js`, `vorschau` rechnet ohne `aufschlag`, `bewerteKarte` mit; `ui/abrufen/lauf.js`, `abstaende` gibt keinen mit. Nachgestellt in `sim/klein.mjs` (Aufschlag 0,7).
- **Wirkung:** 2 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Zusammen mit B1 den Aufschlag auch in die Vorschau geben. Erledigt, wenn Knopf und gespeicherter Termin auch bei solchen Karten übereinstimmen.

## Geprüft und in Ordnung

- Tageslimit je Fach und „in allen Fächern zusammen“ (0 = aus) werden eingehalten.
- Aufschlag wirkt nur auf den Termin, nie auf die FSRS-Werte (Regel 2).
- Stillgelegt wird erst nach 8 Rückfällen bei Gelerntem; Freigeben zählt neu.
- „Durchgeklickt“ verschiebt keinen Termin.
- „Dringlichkeit“ (Priorität) wirkt nur beim Fragen, und so steht es auch da.
- Am Klausurtag zählt die Klausur noch, danach nicht mehr; zwei Klausuren kurz hintereinander stören sich im Plan nicht.
- Fleißiges Lernen: keine Karte bleibt liegen, der Rückstand bleibt begrenzt.

## Für andere Bereiche

- Oberfläche: Der Schaltertext „Spätere Wiedervorlage“ verspricht „frühestens nach 8 Karten“. Nach der Uhr (Regel 171) kommt die Karte bei 20 Sekunden je Karte schon nach 3.

## Nicht prüfbar

- Wie gut du dich wirklich erinnerst: Die Simulation erfindet das. Die echten Zahlen sind noch klein.
- Verhalten am echten iPhone; L3 wurde nur im Quelltext verfolgt.
