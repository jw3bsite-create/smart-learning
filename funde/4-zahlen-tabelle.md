# Alle Zahlen, die Anchor zeigt

Agent 4 „zahlen“, Stand 24.12.2026. „(Z…)“ verweist auf `4-zahlen.md`. Die Zeilennummer zeigt auf die Anzeige oder den Anfang der rechnenden Funktion; steht keine da, gilt die ganze Datei. Nicht enthalten sind Nummern in Editor und Einlesen (Karte N, N erkannt).

## Startseite

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „Abi N von Z“ | hochgerechnete Abi-Punkte und Ziel | `src/ui/start/Ziele.jsx:29`, `src/core/noten.js:605` |
| „Halbjahr N von Z“ | Schnitt des laufenden Halbjahrs und Ziel | `src/ui/start/Ziele.jsx:34`, `src/core/noten.js:370`, `src/core/noten.js:703` |
| Balken unter Abi/Halbjahr | Anteil erreicht, offen und verschenkt | `src/ui/start/Ziele.jsx`, `src/core/noten.js:555` |
| Kopfzeile „N Tage“ bis Abitur | Tage bis zur ersten Prüfung | `src/core/abitur.js:41` |
| „Fünf abgerufen, morgen …“ | heute abgerufene Karten und morgen wartende (Z2) | `src/core/startseite.js:83`, `src/core/startseite.js:51`, `src/core/startseite.js:63` |
| „Morgen warten N Karten.“ | schon gelernte Karten mit Termin bis morgen | `src/core/startseite.js:63`, `src/ui/Startseite.jsx:113` |
| „Fehler N von M“ / „N Fehler von gestern“ | gestern falsch beantwortete Karten | `src/ui/start/Tagesfrage.jsx:8`, `src/core/fehler.js:133` |
| „Karte 6 von 24“ (Weitermachen) | Stelle im zuletzt geöffneten Stapel | `src/ui/start/Weitermachen.jsx`, `src/core/startseite.js:143` |
| „19 von 39 Karten halten schon bis zum Termin“ | Karten der Klausur, deren Gedächtnis bis dahin reicht | `src/core/startseite.js:98`, `src/ui/start/Weitermachen.jsx:87` |
| „Heute reichen 14 Karten“ | heute für die Klausur anstehende Abfragen | `src/core/startseite.js:98`, `src/ui/start/Weitermachen.jsx:91` |
| Lerntage (Wochentage oder „N Tage am Stück“) | gelernte Tage | `src/core/startseite.js:176`, `src/ui/Lerntage.jsx:27` |
| „Heute N Abrufe“ | alle Antworten des Lerntags, auch Übungen (Z5) | `src/ui/Startseite.jsx:149`, `src/core/straehne.js:54` |
| „Gleichung des Tages“, Zahlen 1 bis 25 | wählbare Koeffizienten | `src/ui/Reaktion.jsx:136` |
| Anker „Abrufen, N heute“ | heute anstehende Abfragen aller Fächer | `src/core/warteschlange.js:245`, `src/core/store.jsx:143` |

## Abrufen und Ende der Runde

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „Noch N“ | offene Abfragen der Runde | `src/ui/ueben/Rahmen.jsx:73` |
| „noch N von M“ (Fortsetzen) | Rest einer unterbrochenen Runde | `src/ui/Leiste.jsx:131` |
| Balken der Runde | Anteil geschafft | `src/core/fortschritt.js` |
| „Schritt N von M“ | Schritt im Rechenweg | `src/ui/abrufen/Unten.jsx:49` |
| Ende: Linien und Satz | Ergebnis der Runde | `src/core/rundenende.js:16`, `src/core/rundenende.js:35` |
| „N Karten vorab üben“, „N neue Karten“ | was nach der Runde noch geht | `src/ui/abrufen/WeiterMit.jsx:17`, `src/core/warteschlange.js:502` |
| „Morgen warten N Karten.“ | morgen fällige Abfragen | `src/ui/abrufen/NichtsFaellig.jsx:21`, `src/core/warteschlange.js:308` |
| „In N Tagen“ (Endspurt) | Tage bis zur Klausur | `src/ui/abrufen/NichtsFaellig.jsx:29` |

## Rundenauswahl

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| Fach-Pillen „Mathe N“ | heute je Fach anstehende Abfragen | `src/ui/RundenBlatt.jsx:53`, `src/core/warteschlange.js:245` |
| Mengen (klein, mittel, alle N) | Größe der Runde, Summe der gewählten Fächer | `src/ui/RundenBlatt.jsx:57` |

## Stapel

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „Heute dran“: „N heute“ | heute anstehende Abfragen je Stapel (Z3) | `src/ui/stapel/Uebersicht.jsx:38`, `src/core/stapelliste.js:23` |
| Ordner „N Stapel“ | Stapel im Ordner | `src/ui/stapel/Liste.jsx:61` |
| Zeile eines Stapels (Zusatz und Linien) | Zahl der Karten, Fach, Stand der Karten | `src/core/stapelliste.js:85`, `src/core/stapelliste.js:37` |
| Vorlesetext „N Karten, M heute dran“ | nur für Vorlesegeräte, nur Fälliges | `src/ui/stapel/StapelZeile.jsx:31` |
| Suche „N Karten, M Stapel“ | Treffer | `src/ui/stapel/Suche.jsx:27` |
| „Ähnliche Stapel“: Karten, Abrufe, fest, „N nur hier“ | Vergleich zweier Stapel | `src/ui/stapel/Aehnliche.jsx:53` |

## Stapelseite

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „Spanisch, 30 Karten“ | Karten im Stapel | `src/ui/stapel/Stapelseite.jsx:55` |
| „Karte 1, hält noch 4 Tage“ | geschätzte Haltbarkeit der gezeigten Karte | `src/core/stapelseite.js:22` |
| „N Karten abrufen“ / „N von M“ | heute anstehende Abfragen (Z8) | `src/core/stapelseite.js:75` |
| „Die nächste Karte kommt in N Tagen“ | nächster Termin | `src/core/stapelseite.js:83` |
| „Alle N Karten zeigen“ | Länge der Liste | `src/ui/stapel/Kartenliste.jsx:114` |
| „N Karten kommen nicht dran“ | ausgenommene Karten | `src/ui/stapel/Stapelseite.jsx:295` |
| „Ruht seit N Tagen … N Karten fällig“ | Dauer und Liegengebliebenes | `src/ui/stapel/Stapelseite.jsx:79` |
| Anders üben „Alle N Abfragen“ | ganzer Stapel | `src/ui/stapel/AndersUeben.jsx:38` |

## Fächer

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| Fachkarte: rechter Text und Infozeile | heute, nächste Klausur, Stapel | `src/core/faecherseite.js:49`, `src/core/faecherseite.js:56`, `src/core/faecherseite.js:24` |
| „Punkte 13 von 14“ | Punkte und Ziel des Fachs | `src/ui/faecher/Angaben.jsx:13`, `src/core/faecherseite.js:66` |
| Vorlesetext „N Karten heute“ | heute im Fach | `src/ui/faecher/Brieftasche.jsx:98` |

## Fachseite

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „N Karten abrufen“ | heute im Fach oder Ordner | `src/ui/faecher/Fach.jsx:127`, `src/core/stapelseite.js:75` |
| Lagesatz und „Karten, die sitzen“ | Anteil sicherer Karten | `src/core/faecherseite.js:135`, `src/ui/faecher/Angaben.jsx:18` |
| Klausuren: „in N Tagen“, „N Stapel“ | Abstand und Umfang | `src/core/klausuren.js:129`, `src/ui/faecher/Klausuren.jsx:107` |
| „So sicher willst du sein N %“, „Neue Karten am Tag“ | Einstellungen des Fachs | `src/ui/faecher/Dialoge.jsx:45`, `src/ui/faecher/Dialoge.jsx:51` |

## Kalender

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| Die nächsten vier Wochen, Höhe und Satz je Tag | fällige Abfragen je Tag und Klausuren | `src/ui/faecher/WasKommt.jsx:18`, `src/core/faecherseite.js:113`, `src/core/warteschlange.js:308` |

## Punkte

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| Säulen und Zahl je Fach | Fachpunkte (gerundet, genau oder beides) | `src/core/noten.js:280`, `src/core/noten.js:337`, `src/core/noten.js:414` |
| Halbjahresschnitt | Schnitt der gerundeten Fachpunkte | `src/core/noten.js:370`, `src/core/punkteseite.js:89` |
| Abi: Punkte, Note, Ziel | Hochrechnung | `src/core/noten.js:605`, `src/core/noten.js:528`, `src/core/punkteseite.js:108` |
| „Nötig im Schnitt“ | was ab jetzt nötig ist | `src/core/noten.js:638`, `src/ui/punkte/Uebersicht.jsx:183` |
| Ziel je Halbjahr „aus dem Abi-Ziel“ | abgeleitetes Ziel | `src/core/noten.js:687` |
| Fachblatt: Anteil „zählt N %“ | Gewicht einer Leistung | `src/core/punkteseite.js:159`, `src/ui/punkte/Fach.jsx:21` |
| „Mit N bleibst du bei M“ | Probe der nächsten Leistung | `src/core/punkteseite.js:191`, `src/ui/punkte/Fach.jsx:71` |
| Verschenkt, Bestfall | nicht mehr holbare Punkte | `src/core/noten.js:555`, `src/core/noten.js:592` |
| Gewichtung in % | schriftlich gegen mündlich | `src/ui/punkte/Gewichtung.jsx:23` |

## Fortschritt

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „N Tage“ In Folge | laufende Reihe von Lerntagen | `src/core/straehne.js:85` |
| „Heute N von 15“, „längste Reihe“, Ruhetage | Stand des Tages (Z6) | `src/core/rueckblick.js:78`, `src/core/straehne.js:155` |
| Tageslinien „N Abrufe“ | alle Antworten je Tag | `src/core/rueckblick.js:59` |
| Lernzeit: Dauer, Abrufe, geschrieben | Zeit je Tag, Woche, Monat | `src/ui/rueckblick/Lernzeit.jsx:39`, `src/core/rueckblick.js:25`, `src/core/lernzeit.js:273` |
| „Dieses Jahr N Std.“ | Jahressumme | `src/core/rueckblick.js:48` |
| Zeit je Fach | Lernen und Schreiben je Fach | `src/core/lernzeit.js:257` |
| „N Abfragen sitzen fest von M, fällig sind F“ | Stand aller Abfragen | `src/ui/rueckblick/Fortschritt.jsx:66` |
| Stapel: „N Karten in M Abfragen, K fest“, Prozent | Stand je Stapel (Z8) | `src/core/rueckblick.js:87`, `src/ui/rueckblick/Fortschritt.jsx:73` |
| Zuletzt geübt: „N von M“ | Ergebnis der Übungen | `src/core/rueckblick.js:151` |
| „Punkte, Schnitt über alles“ | Gesamtschnitt | `src/core/noten.js:386`, `src/ui/rueckblick/Fortschritt.jsx:152` |

## Einschätzung

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| Große Prozentzahl | wie oft „sicher“ richtig war | `src/core/kalibrierung.js:48`, `src/core/rueckblick.js:116` |
| „Letzte 30 Tage“, „Davor“ | dieselbe Quote für zwei Zeiträume | `src/ui/rueckblick/Einschaetzung.jsx:57` |
| Je Fach „N-mal sicher“ | Quote und Anzahl je Fach | `src/core/kalibrierung.js:85` |
| „Abrufe mit Einschätzung“ | Grundmenge | `src/ui/rueckblick/Einschaetzung.jsx:70` |
| Was du behältst, Prozent je Abstand | Quote nach 1 Tag, 1 Woche, 1 Monat | `src/core/kalibrierung.js:141`, `src/core/rueckblick.js:98` |
| Mehr-Seite: „Sagst du sicher, stimmt es zu N %“ | dieselbe Quote | `src/ui/Mehr.jsx:101` |

## Auswertung

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| Quoten mit/ohne Lernregel „k von n“ | Wirkung je Regel | `src/ui/rueckblick/Auswertung.jsx:31`, `src/core/wirkung.js` |
| „Wiederholungen N von M“ | reicht die Menge für die Anpassung | `src/ui/rueckblick/Auswertung.jsx:9`, `src/core/optimierer.js` |

## Fehlerheft

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „N Rückfälle“, Datum | wie oft die Karte durchfiel | `src/ui/Fehlerheft.jsx:41` |
| „N noch mal üben“ | gestrige Fehler | `src/core/fehler.js:172`, `src/core/fehler.js:155` |
| Mehr-Seite: „N sind von gestern“ | dieselbe Zahl | `src/ui/Mehr.jsx:94` |

## Übungen

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „noch N“, Balken | offene Aufgaben | `src/ui/ueben/Rahmen.jsx:73` |
| Ende „N von M saßen auf Anhieb“ | Treffer im ersten Versuch | `src/ui/ueben/Ende.jsx:54` |
| Test: „N Prozent“, „M von K richtig“ | Testergebnis | `src/modes/Test.jsx:105`, `src/core/testbau.js` |
| Test: „höchstens N“ Aufgaben | Obergrenze | `src/modes/Test.jsx:74` |
| Lernen: „N Karten kennst du schon“ | Stand der Lernrunde | `src/modes/Lernen.jsx:41`, `src/core/lernsitzung.js` |
| Karteikarten: gewusst/noch üben | Ergebnis des Durchgangs | `src/modes/Karteikarten.jsx:194`, `src/core/karteikartenende.js` |
| Frühere Ergebnisse | Datum und Quote | `src/ui/ueben/Fruehere.jsx:12` |

## Prüfungen

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „N von M“ / „Läuft“ | abgehakte Erwartungspunkte | `src/ui/Pruefungen.jsx:17` |
| Uhr | Restzeit | `src/ui/Zeitmesser.jsx` |

## Papierkorb

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „N Karten“, Linie je Eintrag | Umfang und verbleibende Tage (60) | `src/ui/Papierkorb.jsx:26`, `src/core/papierkorb.js` |

## Mitteilungen

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „Prüfung in N Tagen, M Karten offen“ | alles Fällige und Ungesehene (Z7) | `src/core/mitteilungen.js:52`, `src/core/warteschlange.js:277` |
| „seit drei Wochen … N Karten“ | lange liegengebliebenes Fach | `src/core/mitteilungen.js:87` |

## Erinnerung

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „Heute sind N Karten fällig“ | Zahl für die Push-Nachricht | `src/ui/einstellungen/Push.jsx:36`, `src/core/pushplan.js` |
| Mitteilung am Gerät | Fälliges beim Öffnen | `src/core/erinnerung.js:101` |

## Einstellungen

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| „Karten je Runde“, „Neue Karten am Tag“, „Tagesportion“ | gewählte Grenzen | `src/ui/einstellungen/Lernen.jsx:50` |
| „Lernregeln N von M an“ | eingeschaltete Regeln | `src/ui/einstellungen/Lernen.jsx:46` |
| „N Karten, Größe“ (Tabelle), Speicher | Umfang der Sicherung | `src/ui/einstellungen/Daten.jsx:52` |
| Kopien „N Karten“ | Umfang einer Kopie | `src/ui/einstellungen/Kopien.jsx:60` |
| „höchstens, heute N“ | Aufrufe des Sprachmodells | `src/ui/einstellungen/Erweitert.jsx:27` |

## Cloud

| Beschriftung | Bedeutung | Woher |
|---|---|---|
| Umzug „N von M Karten sind da“ | angekommene Karten | `src/ui/einstellungen/Umzug.jsx:66`, `src/core/umzug.js` |
| Kurzbefehl-Zahl | fällige Karten laut Cloud (nicht geprüft) | `src/core/kurzbefehl.js` |
