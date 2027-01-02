# Oberfläche: Telefon, PC, Tasten, Wege

Farben, Größen, Bausteine und Bewegung stehen in [DESIGN.md](../DESIGN.md). Hier stehen die
Regeln, die man dem Aussehen nicht ansieht.

## Telefon

- **(16)** Eingabefelder nie unter 16 Punkten, sonst zoomt Safari die ganze Seite heran.
- **(17)** `env(safe-area-inset-*)` gehört zu `viewport-fit=cover` (`--oben`, `--unten`).
- **(63)** Am Telefon wird nicht gezoomt (`touch-action: pan-x pan-y` am Wurzelelement).
- **(162)** Bei offener Tastatur treten Leiste und „Fortsetzen“ beiseite
  (`html.tastatur-offen`, `ui/tastatur.js`). Fokus allein reicht nicht: Es zählt nur, wenn
  zugleich der sichtbare Ausschnitt deutlich kleiner ist als der größte je gesehene (182).
- **(188)** **Nie auf `visualViewport` hin etwas verschieben oder rollen.** Safari rollt das Feld
  selbst ins Bild; alles, was dabei nachhilft, lässt die Seite zucken. Der Fokus fürs Tippen
  wird synchron im Tipp gesetzt (`flushSync`), sonst öffnet das iPhone die Tastatur nicht.
  Steht das Feld erst auf der nächsten Seite, hält ein unsichtbares Feld den Fokus, bis es da
  ist (`sucheOeffnen`); `autoFocus` greift dort nicht, weil die Seite verborgen entsteht.
- **(80)** Zieht man den Finger von einem Knopf weg, schluckt `main.jsx` den Klick.
- **(144)** Die Scrollstelle übersteht jeden Dialog (`stelleMerken`, `stelleZurueck`): Safari
  setzt sie bei `overflow: hidden` zurück. Im Chromium zeigt sich der Fehler nicht.

## Dialoge und Menüs

- **(46)** Keine Browserfenster. `bestaetigen`, `erfragen`, `hinweisen` aus
  `ui/Rueckfragen.jsx`, jeweils mit `await`.
- **(150)** Dialoge hängen an `document.body` (`createPortal`): Ein Element mit
  `view-transition-name`, `transform` oder `opacity` unter 1 bildet eine eigene Ebene, über
  die kein `z-index` hinauskommt.
- **(50)** Escape und Tabulator gelten nur dem obersten (`ui/dialogstapel.js`). Nicht selbst auf
  Escape hören.
- Beim Schließen geht der Fokus dorthin zurück, wo er war. Wer ihn danach woanders haben
  will, setzt ihn per `setTimeout` oder noch im Tipp: Steht er beim Schließen schon außerhalb,
  bleibt er dort (iPhone: Nur im Tipp geht die Tastatur auf).
- **(289)** Auch das kleine Menü am PC (`MenueListe` in `ui/basis.jsx`) hängt an `document.body`,
  seine Lage rechnet `core/menuelage.js`. In der Kartenzeile schnitten `overflow: hidden` und
  `content-visibility` es ab, übrig blieb nur „Löschen“. Es zählt im Dialogstapel mit. Die rechte
  Maustaste (`useRechtsklick`) öffnet dieselben Punkte, nie eine zweite Liste; Textfelder behalten
  das Menü des Browsers.
- **(227)** Hinweise (neue Fassung, Speicherfehler) stehen als Karte über der Leiste, in einer
  Runde oben, damit sie nicht auf den Antworten liegen (`ui/Meldungen.jsx`). „Neue Fassung“
  erscheint nicht in Runden. Die kurze Meldung mit „Rückgängig“ ist `ui/Kurzmeldung.jsx`.

## Knöpfe, Tasten, Ziehen

- **(47)** Klickbare Flächen, die keine Knöpfe sein können, bekommen `{...KLICKBAR}`. Alles
  andere ist ein `button`.
- **(48)** `Knopf` und `SymbolKnopf` sind von sich aus `type="button"`.
- **(39)** Tastenkürzel nie auf Zeichen, die man beim Tippen braucht; mit `wenn` eingrenzen.
  `useTastatur` schweigt, solange ein Dialog den Fokus hat.
- **(194)** Alt+N legt einen Stapel an, Alt+E öffnet das Erstellen-Blatt. Geprüft wird `e.code`,
  weil Alt am Mac ein anderes Zeichen liefert.
- **(177)** Wer ein Kürzel ändert, ändert auch die Liste daneben (`KUERZEL` im selben Modus) und
  die Frage `tasten` in `core/hilfe.js`.
- **(54)** Ziehen an der ganzen Zeile (`ui/ziehen.js`): Maus nach ein paar Punkten Weg, Finger
  erst nach kurzem Halten. Felder und Knöpfe darin sind ausgenommen. Alles geht auch ohne Ziehen.
- **(142)** `useZiehen({ gitter: true })` zieht in beide Richtungen, Ziel ist die nächste Mitte.
- **(248)** Die untere Leiste lässt sich ziehen (`ui/leistenzug.js`): Die Markierung folgt dem
  Finger, gewechselt wird beim Loslassen, nach oben weg heißt doch nicht. Das Gerät darf dabei
  weder zurückwischen noch ein Menü öffnen, darum `touch-action: none` und ein eigenes
  `touchstart` am Rand. Tippen und Halten gehen wie immer. Die Markierung ist **eine** Form mit
  einer Farbe (`core/leistenform.js`): Nahe am Anker wächst ein Hals, dann umschließt sie ihn.
  Nie wieder mehrere Kreise übereinander, durchscheinend sah man jeden davon.
- **(249)** Eins von wenigen wählt man mit `Pillen` (`ui/Pillen.jsx`), nie mit einer eigenen Reihe:
  Die helle Markierung gleitet und lässt sich ziehen. Scrollt die Reihe seitlich
  (`art="marken"`, oder sie passt nicht), gehört der Finger dem Scrollen. Was daraus folgt,
  zeichnet React nachrangig, sonst ruckelt die Markierung. Antworten sind keine Schalter und
  stehen in `Antworten` (256).
- **(257)** **Was dem Finger folgt, zeichnet sich selbst**, gleich in `pointermove`: kein
  React-Zustand der Seite, kein Layout. Die Markierung sitzt genau unter dem Finger, nur der erste
  Abstand wird weich aufgeholt. Gemessen wird beim Aufsetzen, nie unterwegs. Die Stelle, an der
  man gerade ist, steht in `ui/stelle.js`, und nur `AnStelle` zeichnet sich neu. Text, der sich
  dabei ändert, hat feste Zeilen und eine feste Höhe, auch wo er leer ist: Sonst springt, was
  darunter steht. Nachgemessen wird mit `test-oberflaeche/gesten.mjs`.
- **(258)** **Was ganz oben steht, lässt sich nach unten zuziehen** (`ui/zuziehen.js`, Rechnung in
  `core/zuziehen.js`): Fach, Stapel und jedes Blatt, nur am Handy, nie die Abrufseite. Zu geht
  es, wenn der Finger über die Hälfte hinauswollte, sonst federt es zurück (263). Der Pfeil bleibt. Dahinter liegt, wohin es
  zurückgeht: beim Stapel die verborgene Hauptseite (245), beim Fach die nachgebaute Liste
  (`Rueckwand`), beide an ihrer Scrollstelle. Wer schon scrollt, umordnet oder eine Säule hebt,
  zieht nichts zu. Ist in einem Blatt etwas eingegeben, geht es nur noch am Kopf, sonst wäre der
  Text mit einem Versehen weg. Der Schwung wird über die Zeit gemittelt, nicht je Meldung: Im
  Stromsparmodus des iPhones kommen nur halb so viele.
  Nach dem Landen bleibt keine Bewegung stehen (kein `fill: "forwards"` ohne Abbruch): Am
  23.12.2026 schienen sonst im nächsten Fach die übrigen Karten durch den Inhalt.
- **(263)** **Was der Finger loslässt, behält sein Tempo; was unterwegs ist, kehrt dort um, wo es
  ist** (`core/feder.js`, Wunsch vom 24.12.2026). Weg und Schwung zusammen entscheiden, ob es zugeht:
  Der Schwung zählt als das, was in einer halben Sekunde noch dazukäme. Seiten schwingen nicht über
  den Rand, darunter läge nichts; Blätter schon. Ein Übergang des Browsers lässt sich nicht
  umdrehen, darum hält `umkehren` (`ui/uebergang.js`) seine Bewegungen an und stellt sie zurück.
  Solange steht im Dokument schon die neue Seite. Der Tipp auf Zurück wird dabei nach seiner Stelle
  gesucht, denn die Bilder des Übergangs verdecken den Knopf. Kennt ein Browser diese Bewegungen
  nicht, springt es wie früher. Knöpfe geben nach, in `.abruf-unten` und `.tagesfrage` nicht.
- **(247)** Auf- und Zugeklapptes springt an seinen Platz, und was darunter liegt, gleitet nach
  (`ui/gleiten.js`). Höhen werden nie bewegt, jedes Bild davon ordnete die ganze Seite neu.
- **(262)** `Knopf` nimmt keinen zweiten Tipp an, solange der erste arbeitet. Dafür muss
  `onClick` sein Versprechen zurückgeben (`onClick={anlegen}`, nicht `() => { anlegen(); }`).

- **(266)** Markieren ist an der Wurzel aus (`grund.css`), an ist es nur an benannten Stellen:
  Eingaben, Kartentext (nicht beim Abrufen), eigene lange Texte und Rückmeldungen darauf, Hilfe,
  Links, Schlüssel, Meldungen. Wer neuen Text zum Abschreiben zeigt, trägt ihn dort ein.
  In Knöpfen und beim Abrufen bleibt es aus, auch am PC und auf der Startseite (Wunsch des Nutzers).

- **(267)** Den Anker gibt es in einer Zeichnung (`core/ankerbild.js`), Fisch und Zeichen der App
  in `core/fischbild.js`, aus der Vorlage des Nutzers. Ursprung ist die Oberkante des Rings: Dort
  endet jede Linie senkrecht, in der Farbe des Ankers und ohne in das Ringloch zu ragen (runde
  Enden etwas kürzer). Um diesen Punkt pendelt er, sonst risse die Verbindung auf. Dünne Linien
  gehen mit `ansatzWeg` weich in den Ring über. Symbole schreibt `npm run symbole`; bis 64 Punkte
  nur der Anker, der Fisch verschwämme. Leicht runde Ecken haben sie, außer für iPhone und Android:
  Die schneiden selbst zu, durchsichtige Ecken würden am iPhone schwarz.

## Wege

- **(38)** Zurück geht über den Verlauf (`zurueck`, `zurueckZu`, `ersetze` in `ui/wege.js`). Ein
  fester Zielweg ist nur der Ersatz, wenn es keinen Vorgänger gibt. Zurück findet jede Seite an
  ihrer alten Scrollstelle, eine neu geöffnete beginnt oben.
- **(228)** Unterseiten schieben sich am Handy herein (`schieben` in `ui/wege.js`, Tiefe je Weg),
  Stapel und Fächer gehen aus ihrer Karte auf (`ui/aufgehen.js`), das Lernen beginnt ohne
  Bewegung. Bewegen tut der Browser (`startViewTransition`, `ui/uebergang.js`). **Die alte Seite
  bleibt stehen, bis die neue fertig gezeichnet ist**, erst dann beginnt der Übergang. Ein Name (`view-transition-name`) darf nur einmal
  vorkommen, sonst fällt der Übergang aus. Das Zurückwischen des iPhones bewegt schon selbst,
  darum schiebt nur, was über `gehe` und `zurueck` läuft.
- **(245)** Die Hauptseiten bleiben im Speicher (`ui/Buehne.jsx`, `<Activity>`), mit ihrer
  Scrollstelle, und werden verborgen vorgezeichnet. Eine verborgene Seite behält ihren Zustand,
  verliert aber ihre Effekte und führt sie beim Wiederkommen erneut aus. Sie liegt weiter im
  Dokument: Wer dort sucht (Klicktest, `querySelector`), grenzt auf die sichtbare Seite ein.
  Was die Seite aus `localStorage` liest, meldet eine Änderung mit `geraetGeaendert`.
- **(287)** Ein Wechsel, den ein neuerer überholt hat, setzt keine Seite mehr (`nummer` in `Buehne.jsx`).
  Zwischen „fertig gezeichnet“ und „zu sehen“ liegt ein Augenblick. Kehrte die Adresse gerade dann um,
  stand nach dem Link aus einer Mail die Startseite da, in der Adresse aber die Cloud.
- **(244)** `useMerker` hat je Schlüssel einen Wert für die ganze App. Zwei Seiten im Speicher
  zeigten sonst zwei Stände.
- **(28)** In der Oberfläche heißt es „Cloud“, im Code weiter `wolke`.
- **(105)** „Zuletzt gelernt“ zählt Geöffnetes (`ui/zuletzt.js`), nicht, was im Abrufen eines
  Fachs zufällig dran war (`NICHT_GEOEFFNET`).
- **(186, 189)** Weitermachen je Stapel (`core/weitermachen.js`): die gemerkte Stelle. Eine Frage
  ohne Stelle nur, wenn sie auch kommt: die der offenen Runde; sonst Stapel und Zahl. Ein bloßes Öffnen behält die Stelle. Eine Stelle gibt es nur, wo in den Karteikarten
  geblättert wurde; sonst steht da, was heute wartet („12 fällig, 7 neu“, `heuteDran` und `dranText`, 91), und der Tipp ruft den
  Stapel ab (`weitermachenStelle`). Nie wieder „Karte 1 von 29“ aus einer fehlenden Stelle.
  Ob Stapel oder Ordner, steht mit Zeichen über dem Namen. Ein Ordner zeigt seine zuletzt gelernten Stapel als
  Zeilen (`drin`), jede geht für sich auf, sein Name öffnet ihn. Alle Karten sind gleich hoch, und die Linien
  nehmen, was der Text übrig lässt: Vorher blieb ohne Frage die halbe Fläche leer (29.12.2026).
- **(192)** Vorschläge (`core/vorschlaege.js`) nennen nur Wege, nie einzelne Karten (Regel 7).
  Zwei fragen nach einer Entscheidung und lassen sich darum für immer wegtippen: „Neue Karten
  verteilen“ und die doppelten Stapel (`wegtippen`, `ui/vorschlaege.js`).

## PC

- **(204)** Ab 1280 Punkten mit feinem Zeiger stehen Liste und Offenes nebeneinander
  (`useZweiSpalten`, `ui/stapel/AmPC.jsx`, `ui/faecher/AmPC.jsx`, `.zwei` in `pc.css`). Bis 1.1.2027 lag die
  Grenze bei 1200: Neben der Seitenleiste blieben dem offenen Stapel dort nur 540 Punkte. Passt ein Titel
  nicht neben die Knöpfe, stehen sie darunter (`.stapel-kopf-zeile`).
- **(265)** Am PC stehen alle Seiten mittig in der Fläche neben der Seitenleiste, und ihre Überschrift in
  derselben Höhe (80, darüber liegt der Pfeil zurück). Ist die Leiste zu, auf einer Achse mit „Fortsetzen“.
  Gemessen im Klicktest `pc-breiten` bei fünf Breiten. Vom 24. bis 25.12.2026 begannen alle an derselben
  linken Kante: Am breiten Fenster klebte der Inhalt links, rechts blieb die halbe Breite leer. Verschieden
  breite Seiten beginnen darum wieder an verschiedenen Kanten.
- **(308)** Ab 1100 Punkten steht links die Seitenleiste (`ui/Seitenleiste.jsx`, Rechnung in
  `core/seitenleiste.js`), darunter überall die Leiste unten. Sie hat drei Stufen: breit (273), schmal (77, nur
  Zeichen) und ganz weg. Die Grenze steht in `ui/seitenlage.js` und im Stilblatt, das nach `data-leiste` am
  Wurzelelement fragt: „auf“, „schmal“, „zu“ oder gar nicht. Ist sie weg, holt die Maus am linken Fensterrand
  sie über die Seite (`data-lugt`), ohne den Inhalt zu schieben. Markiert ist am PC immer der Ort, der zu sehen
  ist (`leistenOrt`), am Handy der Reiter, aus dem man kam: Neben einem offenen Stapel leuchtete sonst „Start“.
- **(290)** Der Name der App steht nur in der Seitenleiste und führt zur Startseite. Er hat keine Fläche und
  keine Farbe, Mint gehört dem Abrufen.
- **(309)** Was die Maus in der Seitenleiste hervorhebt, setzt nur `pointerType: mouse`: Nach einem Finger am
  Touch-Bildschirm bliebe es stehen, auch wenn der PC eine Maus hat. Unter der Maus gibt es keine Fläche: Das
  Zeichen wird 12, das Wort 5 Prozent größer und hell, nichts kippt, hebt sich oder federt (am 1. und 2.1.2027
  hat der Nutzer beides verworfen, erst die Bewegung, dann die Fläche). Nur die Auswahl gleitet: Fläche, Strich,
  Textfarbe und Punkt des Fachs mit derselben Kurve, ab dem Drücken; geöffnet wird beim Loslassen
  (`ui/leistenwahl.js`). Gezogen wandert sie mit, mehr als 90 Punkte rechts daneben geschieht nichts.
- **(310)** In jeder Vollbildansicht ist die Seitenleiste von selbst ganz weg, danach steht sie wie vorher, und
  am Fensterrand kommt sie dort nicht hervor. Gemerkt (`kk:seitenleiste`, je Gerät; bis 2.1.2027
  `kk:seitenleisteZu`) wird nur, was außerhalb einer Runde gewählt wurde. Weg heißt `inert` und
  `visibility: hidden`: Nur der Knopf bleibt erreichbar, und der Rand der Seite (64) hält ihn überall frei.
- **(311)** Beim Klappen wechselt der Platz in einem Schritt, das Gleiten macht `translate` von dort, wo etwas
  gerade zu sehen war (`klappen` in `ui/seitenlage.js`). Eine Bewegung an Breite oder Abstand setzte die
  Seite in jedem Bild neu und ruckelte bei großen Stapeln.
  In der Leiste selbst wird auch schmal nichts neu gesetzt: Die Flächen sind immer 248 breit und werden
  beschnitten (`--sl-weg`), die Wörter blenden aus, jedes Zeichen bleibt auf seinem Platz.
- **(312)** „Zuletzt gelernt“ ordnet sich nur beim Laden und nach einer Runde neu, und nie, solange die Maus
  über der Leiste steht. Sonst läge unter dem Klick ein anderes Fach. Die Länge der Linien folgt der Wurzel
  aus `fachTiefe` (`linienEnde`): Bei vielen ungesehenen Karten sahen sonst alle gleich lang aus.
- **(291)** In der Leiste unten schwingt der Anker unter der Maus nur einmal, immer zu Ende, und ruht dann eine
  Sekunde (`pendeln` in `ui/Leiste.jsx`): Als er der Maus folgte, zappelte er und brach mitten im Schwung ab
  (26.12.2026). In der Seitenleiste gibt er ihr nach, aber stark gedämpft (`core/ankerzug.js`): höchstens etwa
  2 Grad, das Wort voran, der Anker später und weniger weit. Gedrückt führt der Anker, und das Wort weicht ihm
  aus. Die Zahlen sind vom Nutzer an der Vorlage erprobt; `test/ankerzug.test.js` hält die Grenzen fest. Ruht
  alles, läuft kein `requestAnimationFrame`.
- **(292)** Fortschritt und Einschätzung haben am PC eine eigene Anordnung (`rueckblick/…AmPC.jsx`), vom
  Nutzer am 26.12.2026 aus je zwei Entwürfen gewählt. Groß steht nur, was die Seite beantwortet, der
  Rest liegt einen Klick entfernt. Die Abschnitte sind dieselben wie am Telefon (`Abschnitte.jsx`,
  `Gefuehl.jsx`): Was neu dazukommt, muss an beiden Stellen auftauchen. Ein Fach mit weniger als 20
  sicheren Antworten nennt der Satz nie (`gefuehlJeFach`).
- **(293)** Der erste Start (`core/erststart.js`, `ui/erststart/`) kommt nur ohne Bestand und ohne frühere
  Antwort zum Abitur; mit Karten nie von selbst. Sein Stand liegt in `kk:erststart` und überlebt das
  Schließen. **Jahr und Fächer werden erst nach dem letzten Schritt geschrieben** (`einrichten`): So kostet
  Zurück nichts, und nichts Abgewähltes bleibt angelegt. Die Hilfe und `/einstellungen/cloud` gehen vor,
  sonst verdeckte er den Zugang aus einem Link. Wer eingeladen ist, legt unter
  „Ich habe ein Konto oder eine Einladung“ sein Konto an; nach dem Anmelden entfällt der Rest der Einführung.
- **(294)** Die Karte zur Probe ist nur Zeichnung. Sie benutzt die Knöpfe des Abrufens, aber keinen Lauf,
  und schreibt nichts (`einfuehrung.mjs` und `erster-start.mjs` prüfen die Ablagen). „Einführung noch
  einmal ansehen“ läuft über dieselben Seiten mit einem Stand nur im Kopf (`nurAnsehen`).
- **(295)** Die Hinweise an der Leiste messen ihren Eintrag am Bildschirm und warten, solange ein Blatt
  offen ist: Sonst läge „Leeren Stapel löschen?“ unsichtbar darunter.
- **(296)** Das Konto bietet Anchor einmal an, nach drei abgeschlossenen Runden (`sessions`), nur auf der
  Startseite und nie bei begonnener Runde. Jede Antwort gilt (`kk:kontoAngebot`), es gibt kein zweites Mal.
- **(297)** Ein Horcher auf `hashchange` in einer Seite wird einmal angemeldet, nicht bei jedem Zeichnen.
  Das Gerüst horcht zuerst und zeichnet zwischen zwei Horchern neu; wer sich dabei ab- und wieder
  anmeldet, wird übergangen (26.12.2026).
- **(298)** Beispiele (`core/beispiel.js`) kommen in die Fächer, die es schon gibt; ein zweites „Englisch“
  entsteht nicht. Geographie, Englisch und Deutsch hat jeder, Spanisch und Chemie nur, wer das Fach hat
  (Wunsch vom 26.12.2026). Beim Entfernen bleibt, worin inzwischen Eigenes liegt.
- **(300)** Das Wasser neben dem ersten Start am PC (`core/ankerfeld.js`, `ui/erststart/Ankerfeld.jsx`) liegt außen um
  alle Schritte und bleibt dasselbe Element. Entstünde es mit jedem Schritt neu, spränge der Anker. Ein neues
  Ziel lenkt die laufende Bewegung um. Schnur und Anker sind **ein** Pendel, aufgehängt am oberen Rand; der
  Anker richtet sich nach der Schnur, sonst wackelt er für sich. Um ihn bleibt eine Gasse von 13 % frei.
  Steht alles, läuft keine Rechnung weiter.
- **(301)** „Beispiele ansehen“ führt auf `/einstellungen/erweitert/beispiele`. Nur dieser Weg hebt den Abschnitt
  hervor, rollt hin und bietet danach die Startseite an. Ohne ihn stand die Zeile ganz unten, und man suchte sie.
- **(302)** Der Home-Bildschirm (`ui/HomeBildschirm.jsx`, ein Baustein für alle Stellen) kommt nach der Einrichtung
  und **vor** den Beispielen, einmal, nur am Telefon oder Tablet im Browser. Das iPhone gibt der App dort einen
  eigenen Speicher: Was in Safari angelegt wurde, fehlt darin, Beispiele legte man also zweimal an. Android
  teilt den Speicher, darum gilt der Schritt als getan, sobald Anchor als App aufgeht.
- **(303)** Ein Fuß, der unten klebt, hat eine deckende Hintergrundfarbe in `--grund`; der weiche Übergang liegt
  als `::before` davor. Safari ab iOS 26 färbt den Streifen hinter seiner Leiste nach dieser Farbe. Hat der
  Fuß nur einen Verlauf, tastet es das Bild ab und nahm den mintgrünen Knopf (26.12.2026, nachgelesen in
  WebKit, `LocalFrameView::fixedContainerEdges`). Oben gilt dasselbe: Im ersten Start ist nichts
  `position: fixed`, und das Wasser läuft am oberen Rand auf 15 % der Höhe weich aus `--grund` heraus. So steht
  Safaris Leiste oben immer in `--grund` und springt nie um.
- **(304)** Am Telefon taucht der erste Start **einmal** ab, zwischen Willkommen und dem Schritt danach
  (`core/abtauchen.js`, `ui/erststart/blaetter.js`). Beide Seiten liegen im selben Wasser, 40 % der Höhe
  auseinander, und alles hängt am Ort der Kamera: Darum lässt sich die Fahrt unterwegs umlenken. Alle anderen
  Schritte blenden erst aus, dann ein, nichts verschiebt sich. Alte und neue Seite sind **nie zugleich** zu
  sehen. Vorher fiel der Anker allein, das Wasser verging, und die neue Seite erschien in zwei Hälften
  (26.12.2026, vom Nutzer verworfen).
- **(305)** In Ruhe bewegt sich am Telefon nur das Willkommen: Schnur und Anker schwingen 0,8 Grad, das Fischlein
  treibt, beides als `animation` im Stilblatt. Das Wasser ist sonst `display: none`, so ruht auch sie.
- Ein anderer Abschluss als das Abitur käme als eigenes Feld neben `jahr` und `tag` in `abiInForm`
  (`core/abitur.js`): Sätze ohne das Feld blieben Abitur, umzustellen wäre nichts.
- **(214)** Taste F blendet die Liste aus (`useOhneListe`, je Gerät), nicht beim Tippen.
- Am PC öffnet `/` gleich einen Stapel. Neue Karten entstehen in der Zeile: Frage, Antwort, Enter.
- **(116)** Als App installieren: `beforeinstallprompt` wird aufgehoben (`ui/installieren.js`).

## Einstellungen und Hilfe

- **(72)** Einstellungen sind Unterseiten (`/einstellungen/<gruppe>`): aussehen, lernen,
  abitur, lernregeln, erinnerung, stimme, cloud, daten, erweitert. Wer verweist, verweist auf die Gruppe.
- **(73, 183)** Bedienhinweise stehen nur in `core/hilfe.js`, an der Stelle ein `HilfeLink`. Jede
  Antwort hat eine eigene Seite (`/hilfe/<frage>`). Erklärtexte tragen `erklaerung` und lassen
  sich ausblenden, Warnungen nie. `test/hilfe.test.js` prüft jedes „?“. **Wer etwas an der
  Bedienung ändert, ändert die Antwort dazu.**
- **(27)** Schlüssel in `SCHRIFTEN` (`core/schriften.js`) stehen in Einstellungen und
  Sicherungen und dürfen nicht verschwinden; alte bleiben als `alt: true`.
- **(74)** Was nur dieses Gerät betrifft (Stimme, „Liste ausblenden“), liegt in `localStorage` und
  geht nicht in den Abgleich.
