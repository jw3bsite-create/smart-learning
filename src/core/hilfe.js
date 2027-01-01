/*
 * Die Hilfe: alles, was sich erklären lässt, ohne auf der Seite zu
 * stehen. Dort führt höchstens ein kleines „?“ (`HilfeLink` in ui/basis.jsx)
 * zur passenden Frage. Rückfragen und Warnungen, die vor einem Fehler
 * schützen, bleiben an ihrer Stelle.
 *
 * Jede Antwort ist eine Liste kurzer Absätze. Die Kennung (`id`) ist das,
 * worauf die Seiten verweisen (test/hilfe.test.js prüft das).
 */

export const GRUPPEN = [
  { id: "lernen", name: "Lernen" },
  { id: "karten", name: "Karten und Stapel" },
  { id: "rueckblick", name: "Fortschritt" },
  { id: "punkte", name: "Punkte" },
  { id: "geraete", name: "Stimme, Erinnerung und Geräte" },
];

/** Was das Konto ausmacht: steht beim ersten Öffnen der Cloud und in der Antwort dazu. */
export const CLOUD_LAGEN = [
  ["Ohne Konto", "Deine Karten liegen nur auf diesem Gerät."],
  ["Mit Konto", "Deine Geräte gleichen sich von selbst ab."],
  ["Neues Gerät", "Anmelden, und deine Karten sind da."],
];

export const FRAGEN = [
  /* ------------------------------- Lernen -------------------------------- */
  {
    id: "klausurgewicht", gruppe: "lernen",
    frage: "Warum kommen manche Fächer öfter dran?",
    antwort: [
      "Welche Karten fällig sind, entscheidet der Plan. Aus den fälligen wird für jede Runde gezogen, und zwar gewichtet: Je näher die Klausur eines Fachs rückt, desto öfter kommen seine Karten, höchstens doppelt so oft. Gehören zur Klausur nur bestimmte Stapel, kommen nur diese öfter. Lange Überfälliges kommt bis zu doppelt so oft.",
      "Was in einer Runde nicht gezogen wird, bleibt fällig und kommt beim nächsten Mal.",
      "Auf der Startseite beginnt die Runde mit einer Karte aus den Stapeln, die du zuletzt gelernt hast. Ist dort nichts fällig, mit einer anderen.",
    ],
  },
  {
    id: "abrufen", gruppe: "lernen",
    frage: "Was macht das Abrufen besonders?",
    antwort: [
      "Abrufen ist der Weg, der den Lernplan bewegt: Hier entscheidet sich, wann eine Karte wiederkommt.",
      "Frage lesen, Antwort im Kopf bilden oder tippen, dann sagen, wie sicher du bist. Damit deckst du auf. Danach bewertest du dich selbst. „Lieber tippen“ gilt für die eine Karte.",
      "Das geht gleich auf der Startseite, Frage für Frage an derselben Stelle. Ein Tipp auf die Frage, die Antwort oder den Anker zeigt dieselbe Runde groß. Schließt du sie, geht es auf der Startseite genau dort weiter.",
      "Steht in der Lösung eine Liste, hakst du nach dem Aufdecken ab, was du hattest. Eine Liste sind Zeilen mit Punkt oder Strich am Anfang und mindestens drei kurze Zeilen untereinander, wenn die Frage nach mehreren Dingen fragt. Beginnt eine Zeile mit einer Zahl oder Formel, bleibt der Strich davor als Minus stehen.",
      "Hat die Karte einen Hinweis, kannst du ihn dir nach zehn Sekunden zeigen lassen. Nach dem Aufdecken steht er nicht mehr da.",
      "Mit der Zeit zeigt deine Sicherheit, ob dein Gefühl stimmt: Wie oft war „sicher“ wirklich richtig? Das steht unter Mehr, Einschätzung.",
      "Die Bewertung gibst du immer selbst, auch wenn das Getippte Zeichen für Zeichen stimmt. Ehrlich bewerten ist Teil des Lernens.",
    ],
  },
  {
    id: "bewerten", gruppe: "lernen",
    frage: "Was bedeuten Nochmal, Schwer, Gut und Leicht?",
    antwort: [
      "Nochmal: nicht gewusst. Die Karte kommt in dieser Runde wieder und bald darauf erneut.",
      "Schwer: gewusst, aber mit Mühe. Der nächste Abstand wächst nur wenig.",
      "Gut: gewusst. Der Normalfall.",
      "Leicht: sofort und mühelos. Der Abstand wächst deutlich. Hat die Lösung Punkte zum Abhaken, geht es erst, wenn alle sitzen, und mit Hinweis gar nicht. Dann ist der Knopf blass.",
      "Darunter steht, wann die Karte dann wiederkommt: „in 8 Karten“, „am Ende“ oder „1 Min.“ heißt noch in dieser Runde. „10 Min.“ heißt, dass sie danach wieder fällig ist, „18 Tage“, dass sie so lange Ruhe gibt.",
      "Warst du langsam, steht beides da: Sie kommt erst in dieser Runde noch einmal, dann zu ihrem Termin. „heute noch“ unter Nochmal heißt, dass sie viermal danebenging und erst in einer späteren Runde wiederkommt.",
      "Vorausgewählt ist nie etwas. Es zählt die Antwort, über der du loslässt; ziehst du den Finger weg, zählt keine.",
      "Bewertest du weniger als anderthalb Sekunden nach dem Erscheinen der Frage, zählt die Antwort nicht. Dann steht kurz „Zu schnell, zählt nicht“ da. Hast du sie wirklich gewusst, tipp auf „Doch zählen“.",
      "Vertippt? Unten steht kurz „Rückgängig“. Später geht es bis zum Ende der Runde über die drei Punkte, „Bewertungen dieser Runde“.",
    ],
  },
  {
    id: "rundengroesse", gruppe: "lernen",
    frage: "Wie groß ist eine Runde beim Abrufen?",
    antwort: [
      "So groß, wie du es unter Einstellungen, Lernen bei „Karten je Runde“ festlegst. Für eine einzelne Runde hältst du den Anker unten gedrückt: Dort wählst du die Menge und bei Bedarf die Fächer.",
      "Dort steht auch, was heute dran ist, etwa „58 fällig, 74 neu“. Fällig sind Karten, die du schon kennst und jetzt wiederholen sollst. Neu sind Karten, die du noch nie hattest; davon kommen jeden Tag nur so viele, wie du je Fach festgelegt hast.",
      "Unter Einstellungen, Lernen begrenzt „Neue Karten am Tag“ alle Fächer zusammen. Darunter steht, bis wann du damit alles einmal gesehen hast, wenn du jeden Tag lernst. Gilt dort „frei“ und warten mehr als hundert neue, schlägt die Startseite einmal eine Zahl vor. Sie gilt erst, wenn du sie bestätigst, und nur auf diesem Gerät.",
      "Mitten in der Runde tippst du oben auf „noch 5“ und machst sie größer oder kleiner. Was du schon beantwortet hast, zählt mit.",
      "Karten, die du falsch hattest, kommen obendrauf: Eine Runde mit fünf hat fünf verschiedene Karten und ihre Wiederholungen.",
      "Danach ist genug für heute. Ist noch mehr fällig, steht es dabei, und „Noch eine Runde“ macht weiter. Jede weitere Runde am selben Tag beendest du mit „Aufhören“. Ist gar nichts mehr fällig, kannst du neue Karten nehmen oder vorziehen. Vorgezogene zählen als Übung und verschieben keinen Termin.",
    ],
  },
  {
    id: "wiedervorlage", gruppe: "lernen",
    frage: "Warum kommt eine Karte in derselben Runde wieder?",
    antwort: [
      "Was falsch war, kommt nach einer Weile noch einmal: spätestens nach ein paar anderen Karten, meist nach etwa einer Minute.",
      "Was du richtig, aber deutlich langsamer als sonst wusstest, kommt einmal später zur Festigung. Das zählt als Übung.",
      "Gemessen wird vom Erscheinen der Karte bis zum Aufdecken. Zeit, in der Anchor nicht zu sehen war, zählt nicht.",
      "Bleibt eine Karte immer wieder hängen, schlägt Anchor vor, sie zu ändern. Oft hilft es, sie schärfer zu fragen oder in zwei Karten zu teilen.",
    ],
  },
  {
    id: "auswahl", gruppe: "lernen",
    frage: "Kann ich auswählen, welche Karten drankommen?",
    antwort: [
      "Du wählst das Fach, darin Ordner oder einzelne Stapel. Welche Karten daraus drankommen, entscheidet der Plan.",
      "Der Grund: Beim Anblick der Frage fühlt man sich fast immer sicherer, als man ist. Wer selbst auswählt, übt am liebsten, was schon sitzt.",
      "Einen ganzen Stapel auf einmal, auch was noch nicht fällig ist, gibt es unter „Anders üben“. Stoff, der gar nicht geprüft wird, nimmst du mit „Kommt nicht dran“ heraus.",
    ],
  },
  {
    id: "kommt-nicht-dran", gruppe: "lernen",
    frage: "Was heißt „Kommt nicht dran“?",
    antwort: [
      "„Kommt nicht dran“, im Stapel oder direkt beim Abrufen, nimmt eine Karte aus dem Abrufen und aus den Übungen. Sie zählt nirgends mehr mit, ihr Lernstand bleibt erhalten.",
      "Gedacht ist es für Stoff, der nicht geprüft wird, nicht für „kann ich schon“. Ob eine Karte sitzt, zeigt nur das Abrufen.",
      "Zurückholen: im Stapel ganz unten auf „Karten kommen nicht dran“ und dann auf „Wieder lernen“.",
    ],
  },
  {
    id: "rundenende", gruppe: "lernen",
    frage: "Was zeigen die Linien am Ende einer Runde?",
    antwort: [
      "Jede Linie ist eine Karte aus der Runde. Je tiefer sie hängt, desto später kommt die Karte wieder. An der tiefsten hängt der Anker.",
      "Ein Tipp ins Wasser überspringt die Fahrt nach unten. Danach ziehst du mit dem Finger, dem Mausrad oder den Pfeiltasten wieder hinauf und siehst dir die anderen Linien an.",
      "„Nicht gezählt“ heißt, dass du zu schnell bewertet hast. Hinter den drei Punkten oben rechts steht jede Karte der Runde. Dort zählst du sie doch oder änderst eine Bewertung.",
    ],
  },
  {
    id: "ruhen", gruppe: "lernen",
    frage: "Was heißt „Stapel ruhen lassen“?",
    antwort: [
      "Ein ruhender Stapel kommt eine Zeit lang nicht dran, etwa 50 Tage nach einer Klausur. Danach erinnert dich eine Zeile ganz oben unter „Mehr“. Zurückholen kannst du ihn jederzeit.",
      "Einstellen im Stapel über die drei Punkte oben rechts: „Im Abrufen ruhen lassen“.",
    ],
  },
  {
    id: "karteikarten", gruppe: "lernen",
    frage: "Wie funktionieren die Karteikarten?",
    antwort: [
      "Antippen dreht die Karte um. Nach rechts wischen heißt „Weiß ich“, nach links „Noch üben“, nach oben „Mit Mühe“. Dieselben drei stehen darunter als Knöpfe.",
      "Was du nicht wusstest, kommt in derselben Runde wieder. Mit Mühe Gewusstes nicht, am Ende kannst du es aber noch einmal nehmen.",
      "Mischen, welche Seite zuerst kommt und „Von allein weiter“ liegen hinter den drei Punkten. Beim letzten drehen sich die Karten selbst um: Ein Balken zeigt, wie lange du noch nachdenken kannst, und je länger die Antwort, desto mehr Zeit bleibt.",
      "Karteikarten sind eine Übung. Sie zählen zu deiner Lernzeit, verschieben aber keinen Termin.",
    ],
  },
  {
    id: "lernmodus", gruppe: "lernen",
    frage: "Wie ist der Lernmodus aufgebaut?",
    antwort: [
      "Lernen läuft, bis alles sitzt. Jede Karte kommt erst zum Erkennen, dann zum Schreiben, danach gilt sie als gemeistert.",
      "Falsch heißt eine Stufe zurück, und die Karte kommt am Ende der Runde noch einmal.",
      "Hörst du auf, geht es später dort weiter. Wie viele Fragen eine Runde hat, steht unter Einstellungen, Lernen.",
      "Auch Lernen ist eine Übung und verschiebt keine Termine.",
    ],
  },
  {
    id: "uebung", gruppe: "lernen",
    frage: "Warum zählen die Übungen nicht für den Plan?",
    antwort: [
      "Viele Übungen zeigen die Antwort schon oder lassen sie wiedererkennen. Das schadet nicht, sagt aber wenig darüber, ob du sie in der Prüfung aus dem Kopf weißt.",
      "Darum bewegt nur das Abrufen die Termine. Zur Lernzeit und zur Lernwoche zählen die Übungen trotzdem.",
    ],
  },

  /* --------------------------- Karten und Stapel ------------------------- */
  {
    id: "umordnen", gruppe: "karten",
    frage: "Wie ordne ich Karten um?",
    antwort: [
      "Im Stapel eine Karte kurz gedrückt halten und ziehen, am PC anfassen und ziehen. Das geht auch in eine andere Sektion, und die Sektionen selbst lassen sich genauso ziehen.",
      "Es geht nur, wenn „Der Reihe nach“ gewählt ist.",
      "Beim Bearbeiten fasst du die Karte an einer freien Stelle an, eine Sektion an ihrem Griff.",
    ],
  },
  {
    id: "sektionen", gruppe: "karten",
    frage: "Wie teile ich einen Stapel in Sektionen?",
    antwort: [
      "Beim Bearbeiten auf das Plus an einer Karte tippen und „Sektion“ wählen. Sie entsteht direkt darunter, und die Karten danach gehören zu ihr, bis die nächste Sektion beginnt. Das Plus oben rechts legt sie ans Ende.",
      "Eine Sektion ist keine Karte: Sie wird nicht abgefragt. Du kannst sie im Stapel aber einzeln üben.",
      "Entfernst du eine Sektion, bleiben ihre Karten und gehören zur Sektion davor.",
    ],
  },
  {
    id: "markieren", gruppe: "karten",
    frage: "Wie markiere ich Karten?",
    antwort: [
      "Im Stapel auf den Stern rechts an der Karte tippen, noch einmal nimmt ihn wieder weg. Am PC erscheint er, sobald die Maus auf der Karte steht. Beim Abrufen geht es über die drei Punkte.",
      "Markierte Karten kannst du dir im Stapel allein zeigen lassen und in den Übungen allein üben. Auf den Plan wirkt der Stern nicht.",
    ],
  },
  {
    id: "klausuren", gruppe: "karten",
    frage: "Wie lege ich Klausuren an und ordne ihnen Stapel zu?",
    antwort: [
      "Im Fach unter „Klausuren“: Datum, Name und was drankommt. Wählst du nichts aus, gehört das ganze Fach dazu. Du kannst Ordner nehmen, sie bringen ihre Unterordner mit, oder einzelne Stapel.",
      "Je näher die Klausur, desto öfter kommen ihre Karten dran. Kurz vorher gibt es einen Endspurt nur mit diesen Stapeln.",
      "Danach bleiben die Karten im Plan. Nur was du mit „Nur kurz“ aufgenommen hast, kommt nach dem Klausurtag nicht mehr dran.",
    ],
  },
  {
    id: "sortieren", gruppe: "karten",
    frage: "Wie sortiere ich meine Stapel?",
    antwort: [
      "Im Reiter „Stapel“ rechts über der Liste: nach Fach, zuletzt geändert, Name, Anzahl der Karten, zuletzt gelernt, erstellt, fällig oder Klausur.",
      "Die Filter darüber zeigen nur ein Fach oder nur Stapel ohne Fach. Die Wahl merkt sich das Gerät.",
    ],
  },
  {
    id: "aehnlich", gruppe: "karten",
    frage: "Habe ich einen Stapel doppelt?",
    antwort: [
      "Ganz unten im Reiter „Stapel“ steht „Ähnliche Stapel“, am PC im Menü über der Liste. Anchor vergleicht dort die Wörter der Karten und zeigt Paare, die sich gleichen, auch wenn sie anders formuliert sind.",
      "Steht fast jede Karte zweimal da, sagt es dir auch die Startseite unter „Vorschläge“. Mit dem Kreuz ist der Hinweis weg, auf allen Geräten.",
      "Ein Tipp auf ein Paar stellt beide nebeneinander: wann sie angelegt wurden, wie oft du sie abgerufen hast, welche Karten es nur in einem gibt.",
      "Gelöscht wird dort nichts. Bleiben sollte meist der Stapel mit den Abrufen, denn an ihm hängt dein Lernstand. „Andere Stapel hierher holen“ in seinem Menü holt die Karten des anderen dazu.",
    ],
  },
  {
    id: "erstellen", gruppe: "karten",
    frage: "Wie lege ich etwas Neues an?",
    antwort: [
      "Über das Plus bei Fächern, Stapeln und Karten, am PC auch mit Alt und E. Alt und N legt gleich einen leeren Stapel an.",
      "Stehst du gerade in einem Fach, Ordner oder Stapel, gehört das Neue dazu.",
      "Fächer ordnest du auf ihrer Seite um: kurz halten und ziehen.",
    ],
  },
  {
    id: "navigation", gruppe: "karten",
    frage: "Wie komme ich zurück?",
    antwort: [
      "Auf jeder Seite, in die du hineingegangen bist, steht oben links ein Pfeil. Er bleibt beim Scrollen stehen und führt dorthin, wo du herkamst, auch an dieselbe Stelle der Liste.",
      "Am Handy ziehst du ein Fach, einen Stapel oder ein Blatt auch einfach nach unten zu, wenn du ganz oben stehst.",
      "Eine Runde verlässt du mit dem Kreuz. Sie bleibt offen, und sobald du eine Karte beantwortet hast, steht unten „Fortsetzen“.",
      "Sind mehrere Runden offen, steht darüber, wie viele. Beendest du die vordere mit dem Kreuz, rückt die nächste nach. Auf der Seite, von der eine Runde stammt, heißt der Knopf stattdessen „Runde fortsetzen“. Am PC steht sie unten in der Seitenleiste. Am Handy wird „Fortsetzen“ beim Runterrollen zu einem runden Knopf rechts über der Leiste; rollst du hoch, ist es wieder ganz.",
      "Am iPhone geht auch die Wischgeste vom Rand, am PC die Seitentaste der Maus.",
    ],
  },
  {
    id: "einfuehrung", gruppe: "karten",
    frage: "Wo sehe ich die Einführung noch einmal?",
    antwort: ["Unter Einstellungen, „Einführung noch einmal ansehen“. Sie zeigt nur und ändert nichts an deinen Fächern, Karten und Einstellungen."],
  },
  {
    id: "beispiele", gruppe: "karten",
    frage: "Was sind die Beispieldaten?",
    antwort: [
      "Erfundene Karten passend zu deinen Fächern, mit zwölf Wochen Verlauf. So kannst du jede Seite ansehen, bevor du eigene Karten hast.",
      "Du findest sie unter Einstellungen, Erweitert. Entferne sie dort vor dem ersten Abgleich, sonst wandern sie auf deine anderen Geräte. Was du selbst angelegt hast, bleibt.",
    ],
  },
  {
    id: "lueckentext", gruppe: "karten",
    frage: "Wie lege ich einen Lückentext an?",
    antwort: [
      "Beim Bearbeiten über die drei Punkte der Karte „Lückentext“ wählen. Dann den ganzen Satz schreiben, das Wort markieren, das fehlen soll, und auf „Lücke“ tippen. Es steht dann in doppelten geschweiften Klammern: Wasser zerfällt in {{Wasserstoff}} und Sauerstoff.",
      "Ein Satz darf mehrere Lücken haben. Jede wird einzeln abgefragt und einzeln geplant, die anderen bleiben dabei sichtbar.",
      "Noch einmal auf „Lücke“ tippen, während der Zeiger in einer Lücke steht, macht sie wieder zu gewöhnlichem Text.",
      "Das Feld für die Antwort ist hier freiwillig: Was dort steht, erscheint nach dem Aufdecken als Zusatz.",
    ],
  },
  {
    id: "datei", gruppe: "karten",
    frage: "Wie mache ich aus einer Datei Karten?",
    antwort: [
      "Über das Plus, „Aus einer Datei“. Anchor liest PDF, Word, PowerPoint, Excel, OpenDocument, Text und Markdown. Pages und Keynote vorher als Word oder PDF ausgeben. Eingescannte Blätter gehen über „Aus einem Foto“.",
      "Danach wählst du, was daraus wird. Als Liste: je Zeile eine Karte, etwa aus einer Vokabeltabelle. Aus Überschriften: Jede wird eine Frage, die Antwort schreibst du selbst. Mit Sprachmodell: Es schlägt Fragen vor, die Antworten schreibst du ebenfalls selbst.",
      "Fertige Karten aus einem Fließtext gibt es mit Absicht nicht. Beim Formulieren der Antwort lernst du schon, beim Übernehmen nicht.",
      "Die Datei bleibt auf dem Gerät. Nur wenn du ein Sprachmodell eingerichtet hast und diesen Weg wählst, geht der Text dorthin. Vorher siehst du genau, was gesendet wird.",
    ],
  },
  {
    id: "neue-karten", gruppe: "karten",
    frage: "Warum soll ich neue Karten erst prüfen?",
    antwort: [
      "Alles Eingelesene wartet, bis du es gesehen hast: aus Dateien, Fotos, Quizlet und vom Sprachmodell. Nur was du selbst tippst, ist gleich dabei. So lernst du nur, was du wirklich brauchst.",
      "Je Karte eine Frage: Willst du das in einem Jahr noch wissen? „Ja“ nimmt sie fürs Abi auf. „Nur kurz“ lernt sie bis zur Klausur, danach kommt sie nicht mehr dran. „Nein“ legt sie weg, im Stapel bleibt sie gespeichert.",
      "Steht vorn nur ein Begriff wie „Osmose“, fragt Anchor klein darunter, was genau du dazu wissen sollst. Mach dann eine Frage daraus, sonst passt beim Abrufen jede Antwort. Du kannst es auch lassen.",
      "Stimmt ein ganzer Stapel, geht im Stapel auch „Alle auf einmal“. Umentscheiden kannst du dich jederzeit über die drei Punkte an der Karte.",
    ],
  },
  {
    id: "quizlet", gruppe: "karten",
    frage: "Wie hole ich einen Stapel aus Quizlet?",
    antwort: [
      "Am PC: Den Knopf „Nach Anchor“ aus Einstellungen, Erweitert einmal in die Favoritenleiste ziehen. Danach auf der Quizlet-Seite darauf klicken, und die Karten stehen in Anchor.",
      "Am iPhone: Die Seite des Stapels in Safari teilen und als Webarchiv sichern, dann über das Plus, „Aus Quizlet“, einlesen. Oder auf Quizlet alle Karten markieren, kopieren und dort einfügen.",
      "Ein bloßer Link reicht nicht, Quizlet sperrt das Auslesen von außen.",
    ],
  },
  {
    id: "tasten", gruppe: "karten",
    frage: "Welche Tasten gibt es am PC?",
    antwort: [
      "Abrufen: 1, 2, 3 für sicher, unsicher, keine Ahnung. Nach der Lösung 1 bis 4 für Nochmal, Schwer, Gut, Leicht. Wer einfach lostippt, öffnet das Feld. Z nimmt die letzte Bewertung zurück, S markiert, E bearbeitet.",
      "Karteikarten: Leertaste dreht, Pfeil hoch weiß ich, Pfeil runter noch üben, M mit Mühe.",
      "Neue Karten prüfen: 1, 2, 3 für ja, nur kurz, nein.",
      "Überall: Alt und E öffnet das Plus, Alt und N legt einen leeren Stapel an, Esc schließt. F blendet die Liste links neben einem Stapel oder Fach aus und wieder ein.",
      "Die rechte Maustaste auf einer Karte öffnet dasselbe Menü wie ihre drei Punkte. Strg+B klappt die Leiste links weg und wieder auf, ebenso der Knopf neben dem Namen. Beim Lernen ist sie von selbst zu. Der Name „Anchor“ darin führt zur Startseite, eine offene Runde wartet ganz unten in der Leiste.",
      "In jeder Runde steht die ganze Liste hinter den drei Punkten unter „Tasten“.",
    ],
  },

  /* -------------------------------- Punkte ------------------------------- */
  {
    id: "lernzeit", gruppe: "rueckblick",
    frage: "Was zählt als Lernzeit?",
    antwort: [
      "Gezählt wird nur, solange du beim Abrufen, Üben oder Schreiben von Karten wirklich etwas tust und die App vorn ist. Nach eineinhalb Minuten ohne Tippen steht die Uhr, das nächste Tippen setzt sie fort.",
      "Auf der Startseite zählt nur, was du an der Frage tust: tippen, einschätzen, bewerten. Steht irgendwo „nicht gemessen“, hast du geantwortet, ohne dass die Uhr lief. Bis Weihnachten 2026 war das auf der Startseite so.",
      "Abrufe sind nur, was du im Abrufen bewertet hast. Übungen zählen zur Zeit, aber nicht zu den Abrufen.",
      "Unter „Zeit je Fach“ zählt die Zeit jeder Karte zu ihrem Fach, auch in einer Runde über alle Fächer. „Gemischt“ heißt, was sich keinem Fach sicher zuordnen lässt, etwa eine Runde ohne Antwort. Balken und Reihenfolge zeigen, wie lange du gelernt hast. Was du an Karten geschrieben hast, steht klein darunter.",
      "Eine Linie steht für einen Tag, eine Woche oder einen Monat. Zieh mit dem Finger darüber, dann steht oben, was in der Zeit war.",
    ],
  },
  {
    id: "einschaetzung", gruppe: "rueckblick",
    frage: "Was sagt mir die Einschätzung?",
    antwort: [
      "Vor dem Aufdecken sagst du, wie sicher du dir bist. Hier steht, wie oft du es dann wirklich wusstest.",
      "Im besten Fall hängt „Sicher“ tief und „Keine Ahnung“ kurz. Sind alle drei Linien etwa gleich lang, sagt dein Gefühl noch wenig aus. Horch dann genauer hin, ehe du aufdeckst.",
      "Am PC steht je Fach, wie oft „sicher“ falsch war. Ein Fach mit weniger als 20 sicheren Antworten bleibt blass, da wäre ein Urteil Zufall.",
      "Wer nach dem Antworten einschätzt, hat es leichter als davor. Beides steht darum getrennt.",
      "Was zu schnell beantwortet ist, um gelesen zu sein, wird festgehalten, zählt aber weder für den Plan noch für die Tage in Folge, außer du sagst „Doch zählen“.",
      "Die Striche auf der Startseite sind deine Tage am Stück. Der Anker daneben ist aus, solange heute noch offen ist, und leuchtet, sobald der Tag zählt.",
    ],
  },
  {
    id: "logbuch", gruppe: "rueckblick",
    frage: "Was zählt als Tag am Stück, und was macht der Fisch?",
    antwort: [
      "Ein Tag zählt ab fünf Karten, gelernt oder geübt. Die Zahl stellst du unter Einstellungen, Lernen ein. Zwei Ruhetage im Monat halten deine Reihe. Tippst du auf der Startseite oder am Ende einer Runde auf die Lerntage, geht das Logbuch auf, mit deiner längsten Reihe und den Ruhetagen, die du noch hast.",
      "Das Licht des Fisches wächst mit jedem Tag am Stück. Ein Tag ohne Lernen macht es um ein Drittel kleiner, auch ein Ruhetag. Ganz aus geht es nie.",
      "Morgens ist der Fisch neugierig, tagsüber froh, abends wird er müde, und nachts schläft er, auch wenn für heute nichts mehr wartet. Lernst du, weckt ihn jede Karte ein Stück, nach fünf ist er wach. Am 7. und am 30. Tag und wenn du deine längste Reihe überholst, strahlt er.",
    ],
  },
  {
    id: "behalten", gruppe: "rueckblick",
    frage: "Wie wird gemessen, was ich behalte?",
    antwort: [
      "Gemessen, nicht geschätzt: Wie oft wusstest du eine Karte noch, wenn sie nach einem Tag, einer Woche oder einem Monat wiederkam?",
      "Unter jeder Linie steht, auf wie vielen Abfragen sie beruht. Einen Abstand mit weniger als 20 Abfragen zeigt Anchor nicht, da wäre der Wert Zufall.",
      "Steigt der Wert mit dem Abstand, heißt das meist nicht, dass Warten hilft: Lange Pausen bekommen nur Karten, die schon gut sitzen, und die weißt du eher.",
      "Wird es mit der Zeit weniger, ist das eingeplant, deshalb kommen die Karten wieder. Fällt es unter zwei Drittel, stell im Fach unter den drei Punkten ein, dass du mehr behalten willst.",
    ],
  },
  {
    id: "fehlerheft", gruppe: "rueckblick",
    frage: "Was sammelt das Fehlerheft?",
    antwort: [
      "Jede Karte, die du beim Abrufen nicht wusstest. „Bleibt nicht hängen“ zeigt die, die schon mehrmals danebengingen: Die lohnt es sich zu ändern.",
      "Üben daraus verschiebt keinen Termin. Die Karten kommen im Abrufen trotzdem wieder, wenn sie fällig sind.",
      "„Aus dem Heft nehmen“ blendet eine Karte aus, bis sie wieder falsch ist.",
    ],
  },
  {
    id: "auswertung", gruppe: "rueckblick",
    frage: "Wie wird verglichen, ob eine Lernregel hilft?",
    antwort: [
      "Verglichen werden deine Abrufe, bei denen eine Regel galt, mit denen, bei denen sie nicht galt. Ab 30 Antworten je Seite gibt es ein Urteil.",
      "„Wirkt“ steht da nur, wenn der Unterschied zu groß für einen Zufall ist: Die Bereiche, in denen die wahren Werte mit 95 % liegen, überschneiden sich dann nicht.",
      "Es bleibt ein Vergleich von vorher und nachher. Eine Klausurzeit oder ältere Karten verändern die Zahlen mit.",
      "Ein- und ausschalten kannst du jede Regel unter Einstellungen, Lernen, Lernregeln.",
    ],
  },
  {
    id: "planer", gruppe: "rueckblick",
    frage: "Wie passt sich der Planer an mich an?",
    antwort: [
      "Der Planer schätzt, wann du eine Karte vergisst, und legt sie dir kurz vorher wieder vor. Anfangs rechnet er mit Werten, die aus vielen Millionen Wiederholungen anderer stammen.",
      "Ab 1000 Wiederholungen an späteren Tagen lässt sich aus deinen eigenen ablesen, wie schnell du vergisst. Gerechnet wird an vier von fünf Abfragen, geprüft an der fünften. Nur wenn die neuen Werte dort besser vorhersagen, empfiehlt Anchor sie.",
      "Übernommen wird erst, wenn du es sagst. Deine Termine bleiben, bis eine Karte das nächste Mal drankommt, und zurück geht es jederzeit.",
    ],
  },
  {
    id: "punkte-schnitt", gruppe: "punkte",
    frage: "Wie werden die Punkte gerechnet, was zählt wie?",
    antwort: [
      "Innerhalb einer Art (schriftlich, mündlich, praktisch) zählt jede Leistung mit dem Gewicht ihrer Sorte: Klassenarbeit 1 und Test 0,5 heißt, zwei Tests zählen so viel wie eine Klassenarbeit.",
      "Dann werden die Arten nach ihrem Gewicht zusammengefasst. Eine Art ohne Leistung zählt nicht mit, statt den Schnitt mit null zu drücken. Eine Leistung ohne Punkte („offen“) ebenso.",
      "Im Fach ist jede Leistung eine Säule, und ihre Breite zeigt, wie viel sie zählt. Unter „Gewichtung“ ziehst du am Balken, wie schriftlich und mündlich zueinander stehen, oder nimmst eine Vorlage wie 60 : 40. Dahinter läuft alles sofort mit.",
      "„Für alle Fächer“ übernimmt das Verhältnis und die Gewichte der Sorten überall. Für alle zusammen geht es auch über die drei Punkte oben; praktische Leistungen zählen dort wie mündliche. Danach kann ein Fach wieder sein eigenes Verhältnis bekommen.",
      "Stehen Punkte auf dem Zeugnis, gelten sie statt der Rechnung.",
      "Für jedes Fach wird daraus eine ganze Zahl wie auf dem Zeugnis: ab ,5 aufgerundet, 12,5 sind also 13 Punkte. Halbjahresschnitt, Abi und Ziele rechnen mit dieser Zahl. Ob die Seite gerundet, genau oder beides zeigt, wählst du über die drei Punkte.",
      "Der Halbjahresschnitt ist der Durchschnitt aller Fächer mit Punkten, jedes zählt einmal. Der Schnitt über alles mittelt alle Halbjahresleistungen, nicht die vier Halbjahresschnitte.",
      "Eingeklammerte Fächer sind gestrichelt und zählen in keinen Schnitt und nicht ins Abi. Sichtbar bleiben sie.",
      "Umgerechnet wird mit Note = (17 − Punkte) / 3. Das ist nicht die Abiturnote: Die entsteht aus Block I und Block II mit Einbringungspflichten, und die kennt Anchor nicht.",
    ],
  },
  {
    id: "abitur", gruppe: "punkte",
    frage: "Bis wann zählt „noch … Tage“?",
    antwort: [
      "Bis zum ersten schriftlichen Prüfungstag deines Jahrgangs. Für 2027 ist das der 16. April, für 2028 der 25. April. Spätere Termine stehen noch nicht fest, darum heißt es dort „etwa“.",
      "Jahr und Tag änderst du unter Einstellungen, Abitur. Dort lässt sich das Zählen auch beenden.",
      "Auf deinen Lernplan wirkt das nicht. Der richtet sich nach den Klausuren, die du in den Fächern einträgst.",
    ],
  },
  {
    id: "ziele", gruppe: "punkte",
    frage: "Wie werden das Abi-Ziel und „was ich noch brauche“ gerechnet?",
    antwort: [
      "Das Abi hat höchstens 900 Punkte. Anchor rechnet grob: Jedes Halbjahr bringt seinen Schnitt × 10 ein (höchstens 150), die Prüfungen deinen Schnitt × 20 (höchstens 300). Einbringungspflichten und doppelt zählende Kurse kennt die Rechnung nicht.",
      "Die Leiste: voll ist, was deine Halbjahre schon einbringen. Rot dahinter liegt, was dir bisher entgangen ist; steht unter „Noch ausstehend“, was noch kommt, nur das, was auch mit lauter 15 nicht mehr zu holen ist. Blass ist die Hochrechnung, wenn es so weitergeht. Der Strich ist dein Ziel.",
      "Unter „Abi“ stehen die vier Halbjahre und die Prüfungen als Säulen, die offenen mit deinem jetzigen Schnitt. Der gestrichelte Strich zeigt, was du ab jetzt im Schnitt brauchst: im laufenden Halbjahr, in denen danach und in den Prüfungen.",
      "Die Ziele der Halbjahre folgen von selbst deinem Abi-Ziel. Ein eigenes setzt du mit einem Tipp auf „Ziel …“ neben dem Schnitt; „Automatisch“ holt die Rechnung zurück.",
      "Im Fach steht, welche Punktzahl die nächste Leistung braucht, damit das Fach selbst aufs Ziel kommt. Geht das auch mit 15 nicht mehr, steht es nur dort.",
      "Unter „Noch ausstehend“ trägst du im Fach ein, wie viele Leistungen noch kommen (zum Beispiel 2 Klassenarbeiten oder 1 GFS). Dann rechnen das Verschenkte und die nächste Leistung damit; ohne Eintrag gilt das Fach als so, wie es steht.",
      "Alles ist ein Richtwert zur Orientierung, nicht die Abiturnote.",
    ],
  },
  {
    id: "probe", gruppe: "punkte",
    frage: "Wie probiere ich aus, was eine Note mit meinem Schnitt macht?",
    antwort: [
      "Halte eine Säule kurz, bis sie sich hebt, und zieh sie hoch oder runter: Schnitt und Abi rechnen sofort mit. Mit der Maus ziehst du gleich. Das geht mit jedem Fach, im Fach mit jeder Leistung und unter „Abi“ mit jedem Halbjahr. „Zurücksetzen“ oder das Verlassen der Seite nimmt es zurück.",
      "„Was brauche ich?“ stellt im Fach eine gestrichelte Säule für die nächste Leistung dazu. Sie beginnt bei der kleinsten Punktzahl, mit der das Fach eine Stufe steigt.",
      "Mit der Tastatur: eine Säule anwählen, dann Pfeil hoch und runter. Enter öffnet das Fach.",
      "Ausprobiertes wird nie gespeichert. Eingetragen ist nur, was über „Punkte eintragen“ kommt.",
    ],
  },
  {
    id: "sorten", gruppe: "punkte",
    frage: "Wie lege ich Test, Klassenarbeit oder GFS an?",
    antwort: [
      "Im Fach über die drei Punkte, „Sorten und genaue Gewichte“: Jede Sorte hat ein Gewicht, das für alle Leistungen dieser Sorte gilt. Eine weitere, etwa GFS, legst du bei ihrer Art an. Einen Namen braucht jede.",
      "Steht irgendwo noch „Ohne Namen“, tipp beim Eintragen darauf und gib ihr einen. Punkte und Gewicht bleiben.",
      "Beim Eintragen wählst du die Sorte mit einem Tipp. Zählt eine einzelne Leistung anders, tippst du sie später an: Unter „Name und Gewicht“ bekommt sie ihr eigenes.",
      "Bezeichnungen zählen sich selbst: Klassenarbeit 1, Test 2. Ein eigener Name geht trotzdem.",
      "„Für alle Fächer“ bei der Gewichtung setzt dieselben Sorten im ganzen Halbjahr.",
    ],
  },
  {
    id: "faecher-uebernehmen", gruppe: "punkte",
    frage: "Wie übernehme ich meine Fächer ins nächste Halbjahr?",
    antwort: [
      "Oben das leere Halbjahr antippen. Beim ersten Mal fragt Anchor, ob die Fächer aus dem vorigen mitkommen, und du wählst ab, was nicht passt. Später geht es über „Fächer übernehmen“, auch hinter den drei Punkten. Dort stehen zusätzlich die Fächer der anderen Halbjahre und deine Lernfächer.",
      "Fehlt ein Fach, das es im vorigen Halbjahr gab, steht das unter den Säulen: Übernimm es oder sag „Gehört nicht dazu“, dann fragt Anchor in diesem Halbjahr nicht mehr danach. Solange eines fehlt, steht neben der Hochrechnung, ohne welches Fach sie rechnet.",
      "Von selbst wird nichts eingetragen, und gleich danach lässt sich beides zurücknehmen.",
      "Mit kommen Name, Sorten, Gewichte und die Verknüpfung zum Lernfach, keine Punkte.",
    ],
  },

  /* ---------------------- Stimme, Erinnerung, Geräte --------------------- */
  {
    id: "stimmen", gruppe: "geraete",
    frage: "Wie bekomme ich eine gute Vorlesestimme?",
    antwort: [
      "Anchor nimmt automatisch die beste Stimme, die auf dem Gerät liegt. Unter Einstellungen, Stimme kannst du je Sprache eine andere wählen und probehören.",
      "Am PC: In Microsoft Edge gibt es natürliche Stimmen, gratis. Sie brauchen eine Internetverbindung; ohne Netz liest Anchor mit der Stimme des Geräts.",
      "Am iPhone: in dessen Einstellungen unter Bedienungshilfen, Gesprochene Inhalte, Stimmen die Sprache wählen und eine Stimme mit „Erweitert“ oder „Premium“ laden. Danach Anchor neu öffnen.",
    ],
  },
  {
    id: "erinnerung", gruppe: "geraete",
    frage: "Wie kommen Erinnerungen aufs iPhone?",
    antwort: [
      "Am zuverlässigsten über die App Kurzbefehle: Unter Einstellungen, Erinnerung steht Schritt für Schritt, wie du die Automation anlegst. Sie fragt zu deinen Zeiten, ob etwas fällig ist, und meldet sich nur dann.",
      "Zeiten stellst du je Wochentag ein, auch mehrmals am Tag.",
    ],
  },
  {
    id: "home-bildschirm", gruppe: "geraete",
    frage: "Wie kommt Anchor auf den Home-Bildschirm?",
    antwort: [
      "Am Handy unter Einstellungen, „Auf den Home-Bildschirm“, am PC unter „Auch aufs Handy“. Dort steht der Weg für iPhone und Android.",
      "Auf dem iPhone hat die App auf dem Home-Bildschirm einen eigenen Speicher und fängt leer an. Deine Karten nimmst du über die Cloud oder eine Sicherung mit. Auf Android ist alles schon da.",
    ],
  },
  {
    id: "cloud", gruppe: "geraete",
    frage: "Wie bleiben iPhone und PC auf demselben Stand?",
    antwort: [
      ...CLOUD_LAGEN.map(([wann, was]) => wann + ": " + was),
      "Unter Einstellungen, Cloud und Geräte auf beiden Geräten mit demselben Konto anmelden. Danach gleicht Anchor von selbst ab.",
      "Ohne Cloud bleibt alles auf dem Gerät. Eine Sicherung als Datei gibt es unter Einstellungen, Daten und Sicherung.",
    ],
  },
  {
    id: "datenschutz", gruppe: "geraete",
    frage: "Wer kann meine Karten und Punkte sehen?",
    antwort: [
      "Ohne Cloud niemand außer dir: Alles liegt nur im Browser dieses Geräts. Die App selbst schickt nichts irgendwohin.",
      "Mit Cloud liegen deine Daten im Supabase-Projekt, dessen Adresse du eingetragen hast. Andere Konten im selben Projekt sehen sie nicht, das regeln die Zeilenregeln der Datenbank. Wer das Projekt angelegt hat, kann aber in dessen Verwaltung alles lesen, auch deine Punkte. Wenn dir jemand aus der Klasse seine Adresse gibt, gilt das für ihn.",
      "Wer das nicht will, legt ein eigenes kostenloses Projekt an (Anleitung unter Einstellungen, Cloud und Geräte) oder bleibt ohne Cloud und sichert ab und zu als Datei.",
      "Ein Sprachmodell bekommt nur, was du ihm ausdrücklich schickst, und nur, wenn du eines eingerichtet hast. Schlüssel für Sprachmodell und Cloud stehen weder in Sicherungsdateien noch im Abgleich.",
      "Gib Sicherungsdateien nicht weiter: Sie enthalten alle Karten, die ganze Lerngeschichte und die Punkte.",
      "Dein Konto löschst du selbst unter Einstellungen, Cloud und Geräte. Dann ist alles weg, was davon in der Cloud lag; auf deinen Geräten bleibt es, bis du dort die Daten löschst.",
    ],
  },
  {
    id: "einladen", gruppe: "geraete",
    frage: "Wie gebe ich Anchor an jemanden aus der Klasse weiter?",
    antwort: [
      "Ohne Cloud: Schick einfach die Adresse der App. Jeder lernt dann auf seinem eigenen Gerät, und niemand sieht etwas vom anderen.",
      "Mit deiner Cloud: Ein Konto anlegen kann nur, wer eingeladen ist. Trag unter Einstellungen, Cloud und Geräte bei „Einladungen“ die E-Mail-Adresse ein. Dann „Weiteres Gerät verbinden“: Den Link bekommt die Person, öffnet ihn, legt mit genau dieser Adresse ihr Konto an und bestätigt es über die Mail.",
      "Bedenke: Als Besitzer des Projekts könntest du in der Verwaltung von Supabase ihre Daten sehen. Sag das dazu. Wer das nicht möchte, legt ein eigenes Projekt an oder bleibt ohne Cloud.",
      "„Einladungen“ erscheint nur bei dem, der das Projekt verwaltet, und erst, wenn dort wolke.sql in Fassung 7 ausgeführt ist.",
    ],
  },
  {
    id: "zweiter-faktor", gruppe: "geraete",
    frage: "Was ist der zweite Faktor, und brauche ich ihn?",
    antwort: [
      "Zusätzlich zum Passwort fragt Anchor beim Anmelden nach einem sechsstelligen Code, den eine Code-App auf deinem Telefon anzeigt. Wer nur dein Passwort kennt, kommt dann nicht an deine Daten. Auf dem iPhone kann das die App „Passwörter“, sonst zum Beispiel Google Authenticator.",
      "Der Code kommt einmal je Gerät, danach bleibst du angemeldet. Ein- und ausschalten kannst du ihn unter Einstellungen, Cloud und Geräte, sobald in deinem Supabase-Projekt wolke.sql in Fassung 8 läuft.",
      "Heb den Schlüssel gut auf, am besten in einem Passwortmanager, der ihn auf mehreren Geräten hat. Ist die Code-App weg, kommst du nicht mehr in die Cloud. Deine Karten auf den Geräten bleiben, und wer das Projekt verwaltet, kann den Faktor in Supabase unter Authentication, Users beim Konto entfernen.",
      "Mit einem langen Passwort, das du nirgends sonst benutzt, bist du auch ohne gut geschützt.",
    ],
  },
];

export const frageMit = (id) => FRAGEN.find((f) => f.id === id) || null;
