# Funde Agent 4 „zahlen“

Stand: 24.12.2026. Geprüft mit erfundenem Bestand an der gebauten App und direkt an der Rechnung. Die Prüfskripte liegen in `/tmp/claude-0/s/767468137650/scratchpad/kopie/zahlen/such/`. Alle Zahlen der App stehen in `4-zahlen-tabelle.md`.

### Z1 Der Schalter „Beide Richtungen abfragen“ tut nichts

- **Was man davon merkt:** Man schaltet im Fach „Beide Richtungen abfragen“ ein. Trotzdem fragt Anchor jede Vokabel weiter nur in eine Richtung. Man glaubt, beides zu üben, und übt nur eines.
- **Beleg:** Der Schalter speichert nur am Fach (`src/ui/faecher/Dialoge.jsx:42` und `:60`). Gefragt wird nach dem Stapel: `richtungenFuer(karte, stapel)` (`src/core/model.js:308`) liest das Fach nie, und keine Oberfläche setzt die Richtung am Stapel. An der gebauten App: Nach dem Einschalten steht am Fach `["td","dt"]`, am Stapel nichts, Fortschritt zählt 30 Abfragen bei 30 Karten. Der Satz darunter („Stapel mit eigener Einstellung behalten sie“) verspricht eine Vererbung, die es nicht gibt. Nachstellen: `such/zwei.mjs`, `such/knopf.mjs`.
- **Wirkung:** 5 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Hat ein Stapel keine eigene Richtung, gilt die des Fachs, an allen Stellen, die Richtungen zählen. Fertig, wenn nach dem Einschalten eine Karte in beiden Richtungen kommt und die Zahlen auf Fach, Stapel und Fortschritt sich verdoppeln.

### Z2 „Morgen ist frei“, obwohl morgen neue Karten kommen

- **Was man davon merkt:** Nach dem Tagespensum steht auf der Startseite „Genug für heute. Fünf abgerufen, morgen ist frei.“ Am nächsten Tag warten trotzdem neue Karten. An anderen Tagen steht dort „Neue Karten kommen dazu, sobald du welche anlegst“, obwohl viele neue Karten bereitliegen.
- **Beleg:** `morgenDran` (`src/core/startseite.js:63`) zählt nur schon gelernte Karten, keine neuen. `genugSatz` (`src/core/startseite.js:86`) macht aus 0 „morgen ist frei“, `src/ui/Startseite.jsx:113` den Satz zum Anlegen. An der gebauten App: 30 Karten, 5 je Tag, 5 heute gelernt, 25 noch nie gesehen: „morgen ist frei“. Die Rechnung für den nächsten Tag ergibt bei 10 je Tag und 80 ungesehenen: 10 Karten. Nachstellen: `such/knopf.mjs`, `such/kern.mjs` (Fall C).
- **Wirkung:** 4 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Für „morgen“ dieselbe Rechnung wie für heute nehmen, nur mit dem Zeitpunkt morgen, also mit den neuen Karten. Fertig, wenn der Satz am Abend dieselbe Zahl nennt, die am nächsten Morgen am Anker steht.

### Z3 Stapel zeigen mehr an, als das Fach erlaubt, und umgehen die Pause für neue Karten

- **Was man davon merkt:** Unter „Heute dran“ kann bei drei Stapeln eines Fachs je 10 stehen, zusammen 30, obwohl das Fach nur 10 neue am Tag hergibt. Liegt ein Fach weit zurück und bekommt deshalb keine neuen Karten, gibt ein einzelner Stapel trotzdem welche.
- **Beleg:** `src/core/stapelliste.js:29` rechnet jeden Stapel für sich. Ob ein Fach zurückliegt, wird nur über die gerade übergebenen Stapel gezählt (`src/core/warteschlange.js:144` und `:159`). Gemessen: Grenze 10, je Stapel 30 neue: Fach und Anker 10, „Heute dran“ 10 + 10 + 10. Rückstand 27 (9 je Stapel), Pause an: Fach 27 ohne neue, „Heute dran“ 19 + 19 + 19. Nachstellen: `such/kern.mjs` (Fälle A und B).
- **Wirkung:** 4 · **Aufwand:** mittel · **Risiko für Daten:** nein (der Lernplan bekommt aber mehr neue Karten als gedacht)
- **Vorschlag zur Behebung:** Rückstand und Tagesgrenze immer am ganzen Fach messen und erst danach auf den Stapel einschränken. Bei „Heute dran“ sagen, dass sich die Stapel die Grenze teilen, oder sie anteilig zeigen. Fertig, wenn ein Stapel im Rückstand keine neue Karte gibt und die Summe nicht über dem Anker liegt.

### Z4 „Noch eine Runde“ und „Trotzdem anfangen“ führen zu „Nichts fällig“

- **Was man davon merkt:** Auf der Stapelseite steht der Knopf „Noch eine Runde“, im Blatt am Anker „Trotzdem anfangen“. Ein Tipp startet keine Runde, sondern zeigt „Nichts fällig.“ mit zwei neuen Knöpfen.
- **Beleg:** `src/core/stapelseite.js:76` und `src/ui/RundenBlatt.jsx:44`. An der gebauten App nach erreichter Tagesgrenze, beide Knöpfe: „Nichts fällig. Für heute hattest du genug Neues.“ mit „10 neue Karten“ und „5 Karten vorab üben“. Auf der Stapelseite gelten diese Angebote zudem dem ganzen Fach (nur gelesen, `src/ui/abrufen/NichtsFaellig.jsx`). Nachstellen: `such/knopf.mjs`.
- **Wirkung:** 3 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Die Knöpfe nach dem benennen, was kommt (zum Beispiel „Mehr lernen“ statt „Noch eine Runde“, „Auswahl zeigen“ statt „Trotzdem anfangen“), oder die Auswahl gleich im Blatt anbieten. Fertig, wenn kein Knopf zum Anfangen auf „Nichts fällig“ endet.

### Z5 „Abrufe“ heißt auf zwei Weisen gezählt

- **Was man davon merkt:** Unten auf der Startseite steht „Heute 10 Abrufe“, bei der Lernzeit auf der Seite Fortschritt am selben Tag „4 Abrufe“. Die Hilfe sagt, Übungen zählten nicht zu den Abrufen.
- **Beleg:** Startseite und „In Folge“ zählen mit `abrufeJeTag` (`src/core/straehne.js:54`) auch Übungen mit. Die Lernzeit zählt nur das Abrufen (`src/core/rueckblick.js:30`). Die Hilfe sagt: „Abrufe sind nur, was du im Abrufen bewertet hast“ (`src/core/hilfe.js:239`). Gemessen mit 4 Bewertungen im Abrufen und 12 in Übungen. Nachstellen: `such/lies.mjs /start,/statistik`.
- **Wirkung:** 3 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Wo Übungen mitzählen, „10 Karten geübt“ oder „10 Antworten“ schreiben, „Abrufe“ nur für das Abrufen. Fertig, wenn an einem Tag nirgends zwei verschiedene Zahlen „Abrufe“ heißen.

### Z6 Die „längste Reihe“ ist kürzer als eine, die schon angezeigt wurde

- **Was man davon merkt:** Anchor zeigt „28 Tage in Folge“. Reißt die Reihe, heißt es „Deine längste Reihe waren 10 Tage.“
- **Beleg:** Die laufende Reihe überbrückt Ruhetage (`src/core/straehne.js:85`), die längste (`src/core/straehne.js:155`) nicht. Gemessen: 30 Tage mit Pause an Tag 10 und 20: „In Folge 28“, „längste 10“. Dazu endet die laufende Zählung bei 400 Schritten (`src/core/straehne.js:110`): nach 500 Tagen am Stück „In Folge 400“, „längste 500“. Nachstellen: `such/str.mjs`.
- **Wirkung:** 3 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Beide Zahlen mit derselben Regel für Ruhetage rechnen und die Grenze von 400 entfernen. Fertig, wenn „längste Reihe“ nie kleiner ist als eine Zahl, die „In Folge“ einmal gezeigt hat.

### Z7 Die Glocke nennt vor Prüfungen viel mehr „offene“ Karten als das Fach

- **Was man davon merkt:** Die Mitteilung sagt „Mathe: Prüfung in 3 Tagen, 90 Karten offen.“ Im Fach und am Anker stehen 10.
- **Beleg:** `src/core/mitteilungen.js:46` zählt alles Fällige und alles noch nie Gesehene, ohne Tagesgrenze, und zählt Abfragen, nennt sie aber Karten. Gemessen mit drei Stapeln zu je 30 neuen Karten und Grenze 10. Nachstellen: `such/kern.mjs` (Fall A).
- **Wirkung:** 3 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Entweder die Zahl von heute nehmen oder beides sagen: „10 heute dran, 80 noch nie gelernt“. Fertig, wenn Glocke und Fach dieselbe Heute-Zahl zeigen.

### Z8 „Karten“ meint mal Karten, mal Abfragen, und zwei Hilfetexte stimmen nicht

- **Was man davon merkt:** Ein Lückentext mit drei Lücken ist eine Karte, wird aber als drei „Karten“ angeboten. Im Fortschritt steht „24 Karten in 23 Abfragen“, was niemand versteht.
- **Beleg und Wortlaut:**
  - Knopf im Stapel (`src/core/stapelseite.js:77` bis `:79`): „3 Karten abrufen“, gezählt werden Abfragen. Neu, wenn die Zahl von der Kartenzahl abweicht: „3 Fragen abrufen“.
  - Fortschritt (`src/ui/rueckblick/Fortschritt.jsx:73`, `src/core/rueckblick.js:93`): „24 Karten in 23 Abfragen, 10 fest“. Die eine Karte „Kommt nicht dran“ zählt links mit, rechts nicht. Neu: nur die Karten zählen, die drankommen.
  - Hilfe (`src/core/hilfe.js:25`): „Lange Überfälliges bekommt einen kleinen Zuschlag.“ Tatsächlich wiegt es nach zwei Wochen doppelt so viel (`src/core/klausuren.js:208`). Neu: „Lange Überfälliges kommt bis zu doppelt so oft.“
  - Hilfe (`src/core/hilfe.js:259`): „stell im Fach unter den drei Punkten ein, dass du mehr behalten willst“. Der Menüpunkt heißt „Abrufen einstellen“, der Regler „So sicher willst du sein“. Neu: „im Fach unter den drei Punkten, ‚Abrufen einstellen‘, den Regler höher ziehen“.
- **Wirkung:** 2 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Die vier Stellen wie oben ändern. Fertig, wenn bei einem Lückentext Knopf und Stapelkopf sich nicht mehr widersprechen.

## Geprüft und in Ordnung

Anker gleich Summe „Heute dran“ (ohne Grenzfälle aus Z3) · Fach gleich Summe seiner Stapel · „Fehler von gestern“ auf Start, Mehr, Fehlerheft · Einschätzung auf Mehr und Einschätzung · Punkte 12.1, Halbjahresschnitt und Abi-Punkte auf Start, Punkte, Fortschritt · Lerntag um 3:30 Uhr (Lernzeit und „In Folge“ zählen noch zum Vortag) · Prüfungen und Papierkorb · keine Fehler in der Konsole.

## Für andere Bereiche

- Die Zeile für Vorlesegeräte in der Stapelliste nennt nur fällige Karten als „heute dran“, auch bei ruhenden Stapeln (`src/ui/stapel/StapelZeile.jsx`).
- Start zählt unter „morgen“ eine Karte mit, die noch heute in drei Stunden fällig wird, das Ende der Runde nicht (nur an der Rechnung gemessen).

## Nicht prüfbar

- Zahlen aus der echten Cloud (Kurzbefehl, Erinnerung vom Absender, Abgleich mit zwei Geräten), weil keine echte Adresse angesprochen wird.
- Bei den Übungen und Einstellungsseiten habe ich nur die Sätze und Zahlen im Quelltext durchgesehen, sie nicht durchgeklickt.
