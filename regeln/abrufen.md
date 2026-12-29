# Abrufen, Plan und Zählungen

Lies das vor jeder Arbeit an Runde, Bewertung, Wiedervorlage, Planer, Zählungen,
Strähne oder Lernzeit. Der Ablauf liegt ohne Oberfläche in `core/abruflauf.js`
(Runde), `core/rundenbau.js` (welche Karten), `core/ablauf.js` (Reihenfolge je
Karte); `ui/abrufen/lauf.js` verbindet ihn mit dem Bestand, `modes/Abrufen.jsx`
und `ui/abrufen/*` zeichnen. Prüfungen: `abruflauf`, `ablauf`, `runde`,
`wiedervorlage`, `flow`, `zahlen`.

## Zählen

- **(91)** Dieselbe Sache, dieselbe Zahl. Alles, was sagt, wie viel wartet (Leiste,
  Startseite, Fächer, Stapel, Knöpfe, Runde), rechnet mit `heuteAnstehend`
  (`core/warteschlange.js`): Fälliges plus neue Karten bis zum Tageslimit je Fach.
  Nie eine eigene Formel daneben, auch keine Summe über die Fächer: Mit gemeinsamem
  Tageslimit ergäbe sie mehr. Geschrieben wird es überall mit `dranText`: „58 fällig,
  74 neu“. „Fällig“ ist nie die Summe; eine Summe heißt „Karten“ („132 Karten abrufen“).
  Stapel ohne Fach kommen nirgends vor. „Neu“ heißt: kommt heute; was noch nie dran
  war, heißt sonst „ungesehen“. „Hängt“ zählt Karten (`gesperrtKarten`), im Fehlerheft
  ist jede Richtung eine Zeile. Kurzbefehl und Push zählen, was bis zum Ende des Lerntags
  fällig wird, die App nur, was es schon ist: Darum sagen sie „Heute warten 20 Karten“ und
  nie „fällig“. `test/zahlen.test.js`, `test/rundenwahl.test.js`.
- **(F8, 136, 137)** Karte und Abfragerichtung sind nicht dasselbe: `cardstates`
  zählt je Richtung. Neben „Karten“ steht `stapelKartenStand` (schwächste Richtung).
  Richtungen nie als `td`/`dt` hart schreiben, sondern `richtungenFuer(karte, stapel)`:
  Lückentexte haben `c1`, `c2` …, Aufgaben keine. Lernstände gelöschter Karten bleiben
  in `zustaende`; wer zählt, nimmt `zustaendeImPlan` oder geht über die Karten. Nie
  Gesehenes hat gar keinen Lernstand und fehlt in `zustaendeImPlan`: Anteile am ganzen
  Bestand kommen aus `fachZaehlung().stufen` („Was sitzt“ ergab sonst 21 %).
- **(F9)** Fortschritt kommt aus `cardstates`, nicht aus `progress`. Der alte Fächerplan
  lebt nur für die Übungsmodi.
- **(135)** Zahlen hängen auch an der Uhr: `offen` in `core/store.jsx` zählt alle fünf
  Minuten und beim Zurückkehren neu, sonst stand morgens die Zahl vom Vorabend.
- **(56)** Der Lerntag beginnt um 4 Uhr (`tagesSchluessel`, `lerntagBeginn` in `util.js`).
  Für echte Daten (Termine, Dateinamen) `kalenderSchluessel`. Wer Tage durchzählt,
  rechnet ab 4 Uhr oder mittags, nie ab Mitternacht.
- **(F7)** Ruhetage gelten erst, wenn danach wieder ein Lerntag kommt, und je
  Kalendermonat; eine Lücke über den Monatswechsel bekommt nicht das doppelte Kontingent.
  Wie viele übrig sind, zählt die Reihe, die mit dem heutigen Tag entsteht (`mitHeute`): Nach
  einem verpassten Tag stand sonst „2 von 2“ neben einer Reihe, die keinen Tag mehr aushält.
  Strähne und längste Reihe zählen beide mit `reiheBis` (`straehne.js`): Getrennt gerechnet
  ließ der Rekord Ruhetage aus und war kürzer als die laufende Reihe.
- **(122)** Ein Tag ist voll ab 15 Abrufen, gehalten ab `mindesttagAbrufe` (5, `tagesArt`).
- **(268)** Licht und Laune des Anglerfischs (`core/laune.js`) werden jedes Mal aus `reviews`
  gerechnet und nie gespeichert, sonst liefen zwei Geräte auseinander. Ein Lerntag heißt dort
  dasselbe wie in der Strähne. Auch ein Ruhetag nimmt dem Licht ein Drittel. Ein neuer Rekord
  ist nur der eine Tag, an dem die alte längste Reihe überholt wird (`rekordHeute`), sonst
  strahlte er wochenlang. Zu sehen ist er im Logbuch, am Rundenende und im Widget, nie beim
  Abrufen und nie auf der Startseite. `test/laune.test.js`.

## Die Karte in der Runde

- **(119)** M2: Erst antworten, dann einschätzen, das deckt auf, dann bewerten.
  Wiedervorlagen ohne Einschätzung, sonst verfälschte der zweite Versuch die
  Kalibrierung. Die Erinnerungszeit endet mit dem Antworten (`erinnerungVorbei`).
  Die Kalibrierung trennt nach Reihenfolge (`nachReihenfolge`), nie gemischt.
- **(190 f1)** Sicher, Unsicher, Keine Ahnung stehen schon beim Tippen da (`einTipp`);
  die Wahl deckt auf. Nicht beim Rechenweg und nicht bei Wiedervorlagen.
- **(45)** Ein leeres Feld ist kein Durchklicken: Im Kopf geantwortet und ehrlich
  bewertet ist abgerufen (`reviews.ohneEingabe`). Unecht ist nur, was zu schnell kommt
  (`PLAUSIBEL_AB_MS`, vom Erscheinen bis zur Bewertung), und das nie still: Statt „Rückgängig“ steht
  „Zu schnell, zählt nicht“ mit „Doch zählen“, am Rundenende „nicht gezählt“. „Doch zählen“
  verbucht zur selben Zeit neu (96, `zaehlt`), die gemessene Zeit bleibt. War es die letzte Karte
  auf der Startseite, geht die Meldung samt Rückgängig in die nächste Runde mit. Nach dem
  Neuladen einer aufgedeckten Karte läuft ihre Uhr weiter (`beginn` im Schnappschuss).
- **(208)** Vorgabe ist die Antwort im Kopf; „Lieber tippen“ gilt nur für die eine Karte.
- **(175)** Vor dem Aufdecken führt „Weiterschreiben“ (Rücktaste) zurück ins Tippen
  (`eingabeWiederOffen`), die Erinnerungszeit läuft weiter. Nie beim Rechenweg.
- **(172)** „Hinweis zeigen“ erst nach zehn Sekunden sichtbarer Zeit (`HINWEIS_NACH_MS`),
  je Erscheinen neu; genutzt heißt `reviews.mitHinweis`, und „Leicht“ bleibt blass, auch wenn
  alle Punkte sitzen („Nicht mit Hinweis“). Angeboten wird er groß und auf der Startseite, unter
  der Lösung steht er nicht: Dort hilft er nicht mehr. In den Karteikarten kommt der Hinweis sofort
  (so gewünscht).
- **274** Über der Frage steht klein, woher sie kommt (`core/ueberfrage.js`, `ui/Herkunft.jsx`):
  Farbpunkt und Stapelname, nur bei Karten aus mehreren Stapeln, auf der Startseite immer. Kommt ein
  Wort des Namens ab fünf Buchstaben, ein Eigenname oder eine Zahl daraus in der Lösung vor, steht
  nur das Fach da, sonst wäre die Antwort verraten.
- **(120)** Kernpunkte: Die Listenzeilen der Rückseite werden nach dem Aufdecken
  abgehakt. Was eine Liste ist, sagt allein `gliederung` (`core/kernpunkte.js`), für Anzeige,
  Abhaken, „Thema abrufen“ und Erwartungshorizont: Zeilen mit `•`, mit `- `, `– `,
  `* `, und drei oder mehr kurze Zeilen untereinander, wenn die Frage nach Mehrerem fragt. Im Zweifel
  ist es keine: Ein weggelassener Strich war sonst ein Minus („- 3“ als Nullstelle), und eine falsche
  Liste sperrt „Leicht“. Steht hinter einem der Striche eine Zahl, Formel, Variable oder Gleichung,
  bleibt der ganze Text, wie er ist. Rechenwege und Lückentexte kennen nur `•`. Was daraus
  folgte (alle: Gut, ab der Hälfte: Schwer, sonst Nochmal), steht nur in `reviews.kernpunkte.vorbelegt`, damit sich später vergleichen lässt. Hervorgehoben wird es
  nicht mehr (256). „Leicht“ geht erst, wenn alle abgehakt sind, ob getippt oder im Kopf
  geantwortet. Es fehlt aber nie: Vier Noten stehen immer am selben Platz, sonst tippt der Daumen
  daneben. Es ist dann blass (`aria-disabled`), die Markierung rastet dort nicht ein, und ein Tipp
  oder die 4 sagt kurz den Grund (`ohneLeicht`). In „Diese Runde“ gilt dasselbe, sonst wäre es dort
  der Umweg.
- **(256)** **Schalter gleiten, Antworten nicht.** Einschätzung, Bewertung und die Antworten der
  Übungen stehen in `ui/Antworten.jsx`: nichts ist vorausgewählt, auch nicht nach „Genau richtig“,
  und Enter bewertet nicht. Die Markierung erscheint erst unter dem aufgelegten Finger und folgt
  ihm. Loslassen wählt, Wegziehen bricht ab. Eine hervorgehobene Antwort wäre ein Vorschlag, und
  der Vorschlag verfälschte die Bewertung, aus der FSRS lernt.
- **(190 f8)** „Nochmal“ nach „Sicher“ verbucht erst nach „Weiter“ (`INNEHALTEN_MS`
  gesperrt); bis dahin steht die Lösung allein. Nach einem Neuladen ist nichts halb gebucht.
- **(211)** Notiz zum falschen Schritt (`core/schrittnotiz.js`): freiwillig, nur im
  Gerät, gezeigt erst nach der nächsten Antwort auf dieselbe Karte.
- **(168)** Vor dem Aufdecken liegt über jeder Bildmaske ein Feld (`maskenAntwort`), nur im
  Abrufen. Enter springt ins nächste, im letzten gilt es der Seite. Diagrammkarten
  bekommen keine Felder (198).
- **(92)** `useTippSchutz(zustand)`: Nach jedem Wechsel zählen Tipps auf neue Knöpfe
  kurz nicht, ein ignorierter wackelt. Der Schlüssel muss die Karte enthalten. Auch
  „Rückgängig“ in der Meldung: Es erscheint dort, wo eben „Doch zählen“ stand. Nur für
  Klicks, nicht für Tasten. `ANTWORTFELD`: ohne Autokorrektur und Vorschläge, sonst
  liefert die Tastatur die Antwort mit. „Schwer“ heißt gewusst mit Mühe, nicht falsch.
- **(214)** Ziffern über `code` (`Digit1` …, Ziffernblock), ohne Fokus im Feld direkt,
  beim Schreiben mit Alt.
- **(94)** Hinweise, die genau einmal kommen, laufen über `erstesMal` (je Gerät).

## Die Runde

- **(230)** Nach dem Bewerten steht die nächste Frage sofort da, gespeichert wird im
  Hintergrund; Rückgängig wartet, bis das Speichern durch ist. Vergeht die Meldung im
  Großen, bleibt ihr Platz bis zur nächsten Karte, sonst rückte die Lösung unter dem Blick.
  **Die Lösung der nächsten Karte darf beim Wechsel nie aufblitzen**, auch nicht für ein
  Bild: Die Karte ist je Karte neu aufgebaut (`key`).
- **(93, 212, 217)** Die Runde lebt nicht auf dem Bildschirm. Nach jeder Handlung geht
  ein Schnappschuss (Schlüssel und Zustände, keine Karten) nach `kk:abrufRunden` und in
  die Ablage `stellen`: eine Liste, neueste vorn, höchstens 30 (`RUNDEN_HOECHSTENS`), 30
  Lerntage gültig. Fortgesetzt wird nur am selben Lerntag (`rundeGilt`), später kommt
  erst die offene Karte (`offeneKarte`), dann der heutige Plan. Fehlt eine Karte, lieber
  eine neue Runde als eine halbe. Gespeichert wird hinter den Uhr-Effekten, damit die
  Erinnerungszeit mitgeht. Jede neue Sitzung bekommt eine neue Kennung.
- **(77)** Unter den Fälligen wird nach Klausurnähe gewichtet gezogen
  (`gewichtNachKlausur`), höchstens mal zwei (118). Fällig bleibt fällig.
- **(277)** In den letzten zwei Wochen vor einer Klausur kommt ihr Stoff **vor** allem anderen
  des Fachs (`gewicht.zuerst`), nicht nur öfter: Sonst waren am Klausurtag noch neue Karten des
  Stoffs ungesehen, während fremde drankamen. Das Tageslimit bleibt. „Reicht die Zeit?“
  (`pensumPruefen`) zählt nur den Klausurstoff und rechnet mit dem Limit.
- **(278)** Der Endspurt (letzte sieben Tage, Weg `/abrufen/<fach>/endspurt`) ändert keine
  Festigkeit, sortierte aber danach: Es kamen immer dieselben vierzig. Darum steht hinten, was
  im Endspurt schon dran war (`cramZahl`).
- **(279)** „Morgen warten …“ heißt fällig **und** neu (`morgenAnstehend`), so wie es der Anker
  am nächsten Tag zeigt (Regel 91). „Abrufe“ heißt nur, was im Abrufen bewertet wurde; wo
  Übungen mitzählen, steht „Antworten“.
- **(83)** Eine mitgegebene Startkarte wird aus ihrem Schlüssel gebaut
  (`aufgabeAusSchluessel`), nicht in der Sitzung gesucht: Neue Karten zieht `baueSitzung`
  zufällig, die gesuchte fehlte oft. `test/startkarte.test.js`.
- **(75)** Weg `/abrufen/…/start/<karte:richtung>`. Der Aufbau muss wiederholbar sein: React
  führt Effekte beim Entwickeln doppelt aus.
- **(251)** Die Runde auf der Startseite ist dieselbe wie die des Ankers (`ui/start/Tagesfrage.jsx`):
  einschätzen, Lösung und bewerten geschehen dort, groß geht es mit derselben Karte und
  demselben Stand weiter. Welche Karte dran ist, sagt immer der Schnappschuss, zusammen mit dem
  jetzigen Bestand. Der Augenblick (Uhren, Häkchen, Getipptes) geht über `ui/abrufen/bereit.js`
  mit, hin und zurück, und gilt nur, wenn dort dieselbe Karte an derselben Stelle steht und der
  Lerntag derselbe ist (`mitAugenblick`). Der ganze Lauf ging einmal mit: Dann verbuchte die
  Startseite eine Karte doppelt, die am anderen Gerät schon beantwortet war. Ohne den Augenblick
  begänne die Uhr der Karte neu, und eine Bewertung gleich nach dem Schließen zählte als
  Durchklicken. Zum Großwerden tippt man auf
  den ganzen Platz, auch auf die Antwort; Häkchen, Ton, Bild und Felder darin behalten ihren
  eigenen Tipp. Knopf für Tastatur und Vorleser ist allein die Frage (47). Nach „groß“ steht auch
  die Runde durch die Fehler von gestern wieder da, nach jedem anderen Weg die Tagesrunde.
- **(269)** Bleibt eine Runde offen, während ein anderes Gerät weiterlernt, zieht sie nach dem Abgleich
  nach (`rundeNachziehen`): Was dort beantwortet ist, kommt hier nicht mehr, sonst würde es zweimal
  verbucht und der Abstand wüchse doppelt. Kennt der Stand von dort alle Antworten von hier, gilt er,
  sonst bleibt die Runde von hier. Eigene Antworten erkennt man an ihrer Zeit, darum bleiben die
  eigenen Wiedervorlagen. Die offene Karte weicht nur, wenn sie selbst dort beantwortet ist, und dann
  steht da, warum. Jede Karte merkt sich im Schnappschuss, welche letzte Antwort die Runde kennt (`l`):
  An der Zeit des Schnappschusses sah man es nicht, denn wer erst nach dem anderen Gerät aufdeckt,
  speichert einen jüngeren, und nach dem Neuladen stand die Karte wieder da. Das Nachziehen selbst
  speichert nichts, sonst schöben sich die Geräte ihren Stand im Kreis zu.
- **(252)** Fortsetzen lässt sich nur eine Runde, in der etwas beantwortet ist (`rundeBegonnen`).
  „noch 9 von 9“ war keine Runde, sondern ein geöffnetes Fenster (Regel 9). Die Leiste
  zählt „1 geschafft, noch 40“ (geschafft: was einmal saß, auch wenn es wiederkommt), nennt das
  Gestartete (`rundenName`) und zeigt an, wenn mehrere Runden offen sind; nach dem Beenden sagt sie,
  welche jetzt da ist. Auch „Runde fortsetzen“ auf Stapel- und Fachseite heißt es erst dann. Wo eine Seite die Runde selbst mit „Runde fortsetzen“ anbietet, meldet sie
  das (`useRundeHier`), und nur diese Runde fehlt in der Leiste. Am Handy
  wird sie beim Runterrollen zum runden Knopf (`schrumpfStand`; das Nachfedern am Seitenende zählt
  nicht), in den Einstellungen bleibt es beim Knopf.
- **(253)** Die Größe lässt sich mitten in der Runde ändern (`umfangSetzen`, Tipp auf „noch 39“).
  Beantwortetes bleibt gezählt, hinzu kommt nur, was ohnehin fällig ist (Regel 7).
- **(70)** Wiedervorlage nach Erinnerungszeit (`core/wiedervorlage.js`, Zahlen in `WERTE`):
  falsch nach A Karten wieder (A = 90 s geteilt durch den Stapelmedian, 3 bis 10), langsam
  richtig einmal nach 2·A. Gemessen vom Erscheinen bis zum Umdrehen ohne Zeit im
  Hintergrund (`ui/stoppuhr.js`), als `reviews.erinnerungszeit` neben `antwortzeit`.
  Mediane nur aus richtigen Antworten. Nur die Reihenfolge der Sitzung, nie die Termine.
- **(171)** Zusätzlich holt die Uhr den am längsten Wartenden vor, wenn seine Zeit um ist
  und genug Karten dazwischen lagen (`zeitlichVorziehen`).
  Unter jeder Note steht, wann die Karte wiederkommt: Der Knopf fragt dieselbe Funktion, die
  danach die Runde ordnet (`wiederInRunde`), sonst den Termin („10 Min.“, „heute noch“, „18 Tage“).
  Kommt eine richtige, aber langsame Karte noch einmal, steht beides da, das Nähere zuerst
  (`wannUnterNote`): Nur die Runde hieße unter Schwer, Gut und Leicht dasselbe, nur der Termin
  verschwiege, dass sie gleich wiederkommt. Das vierte „Nochmal“ heißt „heute noch“, denn in der
  Runde kommt sie dann nicht mehr.
- **(123)** M5: falsch frühestens nach 8 Karten (`WERTE_SPAET`), sonst am Rundenende.
  Problemkarte ist, wer vier frühere „Nochmal“ hat (`istProblemkarte`).
- **(55)** `abrufZuruecknehmen` löscht die Bewertung mit Vermerk und stellt den Zustand
  davor her (Taste Z). Das Ergebnis der Runde zählt nur erste Versuche. Eine Wiedervorlage
  wegen Langsamkeit ist Übung; ist sie dann falsch, ein echter Fehler.
- **(96)** Jede Bewertung der Runde lässt sich bis zum Rundenende ändern: zum ursprünglichen
  Zeitpunkt neu verbuchen (`statt`). Gesperrt, sobald dieselbe Karte in der Runde danach noch
  einmal bewertet wurde. War sie seither anderswo dran, wird nachgerechnet
  (`standNachAenderung`): Vorher fiel die spätere Antwort aus dem Plan, und die Spur verdeckte
  es. Dafür trägt jedes Ergebnis `verbucht`, Zeiten, Flag und Modus.
  Schließt das Große, ehe gespeichert ist, trägt die Startseite `verbucht` nach (`unterwegs`).
- **(87)** Der Balken misst, was sitzt, nicht die Stelle: richtig ein Punkt, ein
  Fehlversuch ein halber, je Karte nur der beste Stand (`core/fortschritt.js`).
- **(146)** Am Ende tut Enter, was der große Knopf sagt (288), 1 bis 4 wählen die Größe; Tasten erst
  nach kurzer Sperre und nie aus `e.repeat`, denn wer gerade noch getippt hat, trifft sonst mit.
- **(190)** Die Runde beginnt sofort in der gemerkten Größe. „Genug für heute“ heißt es
  nach einer Runde dieser Größe; ist mehr fällig, steht es dabei.
- **270** Am Rundenende taucht die Ansicht an den Linien hinab bis zur festesten Karte, dort hängt
  der Anker (`core/tauchgang.js`). Gelobt wird nur, was zählt (`tauchText`): War alles zu schnell,
  steht das als Überschrift da. „Fester“ sitzt erst, was frühestens morgen wiederkommt; eine neue
  Karte, die in zehn Minuten wieder dran ist, galt vorher als fester. „Fester“ und „länger als zwei
  Wochen“ zählen nur gewertete Antworten, die in der Runde nie falsch waren (`haelt`), sonst lobte
  der Satz nach einem ganzen Stapel, was vorher schon saß. Alles bleibt während der Fahrt
  bedienbar: Ein Tipp ins Wasser überspringt sie, ein Knopf nicht, er bleibt nur unter dem Finger
  stehen. Solange ältere Antworten laden (`verlaufDa`), schaut der Fisch froh und strahlt nie, danach
  wird sein Licht langsam heller. Am Ende der Übungen kommt er nicht vor, dort ändert sich kein Termin.
- **(286)** Die Strichliste mit Anker (`core/strichliste.js`, `ui/Ankerliste.jsx`): Wie ein Strich
  aussieht, hängt an der Nummer des Kalendertags, nicht an seiner Stelle in der Reihe. Die Stelle
  verschiebt sich, wenn ein dritter Ruhetag im Monat die Reihe kürzt oder ein anderes Gerät Antworten
  nachreicht. Nur ob er quer steht, hängt an der Stelle, sonst ergäben die Bündel nicht die Zahl.
  Ruhetage bekommen keinen Strich. Die Bewegung läuft einmal je Lerntag und Gerät (`kk:strichTag`)
  und gilt erst als gezeigt, wenn die Liste frei im Bild steht: Die Startseite steht auch verborgen
  im Speicher. Bis `verlaufDa` bleibt die Liste leer; aus einem Teil der Antworten gerechnet sprang
  sie von 35 auf 58 Tage. Seit dem 25.12.2026 gibt es nur noch diese Darstellung; `lerntage` in älteren
  Einstellungen und Sicherungen wird nicht mehr gelesen.
- **288** Die Runde, die den Tag voll macht (`mindesttagAbrufe`), endet mit Lerntagen, „Genug für heute.“
  und „Fertig“. Jede weitere am selben Lerntag endet ohne beides und ohne das, was heute noch dran ist;
  groß steht „Noch eine Runde“, klein „Aufhören“. Welche es ist, sagt `weitereRunde`: Es zählt, zu
  welcher Runde die Antwort gehört, die den Tag voll machte, nicht wann die Runde begann. Eine Runde
  liegt oft lange offen, während man anderswo übt. Geht es nicht weiter, bleibt „Fertig“ groß.
  Auf der Startseite stehen die Lerntage nur einmal: oben oder unten. Am PC stehen sie oben nie.
- **(211)** Das Kreuz verlässt ohne Nachfrage, die Runde bleibt offen. Erst das Kreuz an
  „Fortsetzen“ fragt nach.

## Der Plan

- **(35)** Kartenzustände tragen `setId` und `subjectId` mit; Limit, Pensum und Balken
  lesen genau diese. Wechselt eine Karte den Stapel oder ein Stapel das Fach, ziehen sie nach.
- **(118)** M3: `wirksameRetention` hebt vor Prüfungen nicht mehr an und klemmt auf 0,70
  bis 0,99. Gemeinsames Tageslimit neuer Karten: `neuGesamtProTag` über
  `planVorgabenSetzen` im Datenspeicher, damit alle Aufrufer gleich rechnen.
- **273** Was ein Limit bedeutet, rechnet `core/neuedosis.js` Tag für Tag, mit dem gemeinsamen
  Limit und dem jedes Fachs: Ungesehen geteilt durch das Limit verspräche zu viel, sobald ein
  Fach bremst. Den Vorschlag gibt es einmal; er ändert nichts, das tut nur „Übernehmen“ in den
  Einstellungen. Das Limit gilt je Gerät, darum fragt nach dem Übernehmen das andere noch;
  weggetippt ist der Vorschlag auf allen (`stellen`, 217). Pausiert Neues wegen Rückstau (190 f7),
  steht es dabei; ins Datum gerechnet wird die Pause nicht.
- **(190 f5)** `sanfterRahmen`: die leichteste Karte zuletzt, die zweitleichteste zuerst.
  Nur Reihenfolge, nur in gewöhnlichen Runden.
- **(190 f7)** Ab 20 überfälligen Abfragen (`RUECKSTAU_AB`) bekommt ein Fach keine neuen
  Karten, und vorn steht die Tagesportion (`tagesportion`, `portionHeute`) statt der
  ganzen Menge; `offen.gesamt` bleibt die echte Zahl.
- **(7)** Rundengröße ist Umfang, keine Auswahl. Ist alles Fällige durch, fragt das
  Abrufen nur, ob es weitergeht; welche Karten, nimmt `baueWeitere`: neue zählen normal,
  vorgezogene tragen `practice`, damit kein Abstand künstlich schrumpft.
- **(222)** Wofür eine Karte da ist: `zweck` (`abi` oder `klausur`) und `zweckKlausur`,
  `wartet` für Eingelesenes vor der Durchsicht. „Nur bis zur Klausur“ fällt am Tag nach
  der Klausur heraus, am Klausurtag kommt sie noch dran; ist die Klausur gelöscht, bleibt
  sie im Plan. Läge ihr nächster Termin danach, steht dort „nicht mehr“ (`endeDerKarte`).
  Aussortiert ist `nichtRelevant`. Fehlt alles, bleibt die Karte im Plan wie
  immer. Entscheidend ist `istRelevant` in `core/model.js`, nie eine eigene Abfrage.
- **(139)** Eigene Planer-Parameter (`core/optimierer.js`): Mustersuche gegen die eigene
  Historie mit Zug zu den Vorgaben, ab `MINDEST_WIEDERHOLUNGEN` (1000); jede fünfte Abfrage ist
  Prüfmenge, empfohlen nur bei einem Vorsprung über dem Zufall. Übernommen nur per Knopf, wirksam über `parameterSetzen`, gesetzt nur vom
  Datenspeicher. Bestehende Lernstände werden nicht neu gerechnet.
- **(216)** Der Lernstand folgt aus den Antworten (`core/lernstand.js`): `spur` zählt, aus
  welchen er entstand; passt sie nach dem Abgleich nicht, wird nachgerechnet. FSRS streut
  mit fester Saat, darum kommt überall dasselbe heraus. Seit `reviews.fassung` 3 hängt sie an
  Karte, Richtung und Wiederholung, und die Tage zählen nach Lerntagen: Vorher zeigte derselbe
  Knopf binnen Minuten 22, 17 und 20 Tage. Ältere Antworten rechnen weiter mit der alten Saat.
  Der Knopf fragt `vorschau`, und die ruft dieselbe Funktion wie das Verbuchen, samt Aufschlag.

## Maßnahmen aus der Recherche vom 1.12.2026

Jede Änderung soll mehr echte Abrufe oder eine genauere Selbstbewertung bringen. Jede hat
einen Schalter (Einstellungen, Lernen, Lernregeln) und einen Stichtag
(`einstellungen.massnahmenSeit`); jede Antwort trägt `reviews.massnahmen`. Liste:
`core/massnahmen.js`. **Eine Maßnahme kommt erst mit ihrem Commit in `MASSNAHMEN`**, sonst
begänne ihr Stichtag vor dem Bau.

- **(121)** MA: Karteikarten merken sich den Durchgang (siehe uebungen.md, 217).
- **(122)** M4: Brücke (`core/bruecke.js`): nach Karteikarten, Lernen oder Test mit
  mindestens 80 % ein Angebot ins Abrufen; noch nicht Fälliges zählt dort als Übung.
- **(124)** M8: Vorschlag des Sprachmodells erst nach der eigenen Rückseite, nur zum
  Vergleich, ohne Übernehmen (`kiNurFragen`).
- **(125)** M6: Thema abrufen (`modes/Thema.jsx`), ohne Planwirkung.
- **(126)** M9: Aufgabe (`core/aufgabe.js`) mit Operator, Minuten und Erwartungshorizont
  `• (3) …`; keine Richtungen, nur im Modus Aufgaben.
- **(127)** M7 (Prüfungsdeckel) ist nicht gebaut: erst nach Rückfrage.
- **(138)** Wirkung (`core/wirkung.js`): Urteil erst ab 30 je Seite, „wirkt“ nur bei nicht
  überlappenden Wilson-Bereichen. Ein Vorher-Nachher-Vergleich, kein Experiment.

## Lernzeit

- **(25)** Sie zählt Handlungen, nicht offene Fenster: nur auf Lern- und
  Bearbeitungsseiten, sichtbar und mit Fokus, Pausen über `LEERLAUF` fallen heraus. Übersichten
  zählen nicht. Die Startseite ist eine, trägt aber die Runde des Tages: Dort zählt allein die
  Arbeit an der Frage (tippen, einschätzen, bewerten, `anDerFrage`), kein Scrollen und kein
  Tipp daneben. Der Zeitmesser erkennt sie am Platz `.tagesfrage .abruf-unten`; wer ihn
  umbenennt, misst dort nichts mehr. Ältere Tage werden nicht nachgerechnet, sie heißen bei
  mehr als einzelnen Antworten „nicht gemessen“ statt „unter 1 Min.“. Die
  Blöcke liegen nicht im React-Zustand und werden nur geschrieben, wenn sich ihr Ende
  geändert hat, sonst schöbe ein offenes Fenster den Abgleich endlos hinaus. Im
  Prüfbrowser ist `document.hasFocus()` falsch, dort wird nichts gemessen.
- **(264)** „Zeit je Fach“ rechnet `core/fachzeit.js` erst zur Anzeige: Die Zeit vor einer
  Antwort zählt zum Fach ihrer Karte. Ein Block kennt nur das Fach aus der Adresse, darum
  standen zwei Stunden aus Runden über alle Fächer unter „Ohne Fach“. Gespeicherte Blöcke
  werden dafür nie umgeschrieben. Die Fächer ergeben zusammen genau die Gesamtzeit; was
  nicht sicher ist, heißt „Gemischt“, „Ohne Fach“ sind nur Stapel ohne Fach. Balken und
  Reihenfolge messen beide das Lernen.
