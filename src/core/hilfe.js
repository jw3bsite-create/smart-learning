/*
 * Fragen zur App — die Erklärungen, die früher als Text auf den Seiten
 * standen (seit dem 25. November 2026, Wunsch des Nutzers: „cleaner“).
 *
 * Auf den Seiten bleibt ein kleines „?“ (`HilfeLink` in ui/basis.jsx), das
 * hierher springt, zur passenden Frage. Bedienhinweise („gedrückt halten
 * und ziehen“) stehen nur noch hier. Rückfragen und Warnungen, die vor
 * einem Fehler schützen, bleiben an ihrer Stelle.
 *
 * Jede Antwort ist eine Liste kurzer Absätze. Die Kennung (`id`) ist das,
 * worauf die Seiten verweisen — nicht umbenennen, ohne die Verweise
 * mitzuziehen (test/hilfe.test.js prüft das).
 */

export const GRUPPEN = [
  { id: "lernen", name: "Lernen" },
  { id: "karten", name: "Karten und Stapel" },
  { id: "rueckblick", name: "Fortschritt" },
  { id: "punkte", name: "Punkte" },
  { id: "geraete", name: "Stimme, Erinnerung und Geräte" },
];

export const FRAGEN = [
  /* ------------------------------- Lernen -------------------------------- */
  {
    id: "klausurgewicht", gruppe: "lernen",
    frage: "Warum kommen manche Fächer öfter dran?",
    antwort: [
      "Welche Karten fällig sind, entscheidet der Plan. Aus den fälligen wird für jede Runde zufällig gezogen, aber gewichtet: Je näher die Klausur eines Fachs (in den letzten 30 Tagen bis aufs Fünffache am Klausurtag), desto öfter kommen seine Karten, bei zugeordneten Stapeln nur diese. Lange Überfälliges bekommt einen kleinen Zuschlag.",
      "Was in einer Runde nicht gezogen wird, bleibt fällig und kommt beim nächsten Mal.",
      "Auf der Startseite steht die erste so gezogene Frage gleich mit einem kleinen Antwortfeld. Nach dem Antworten sagst du, wie sicher du bist, und die Lösung erscheint. Ein Tipp auf die Frage lässt die Karte groß werden, und es geht ganz normal im Abrufen weiter. Unter Einstellungen → Lernen kannst du stattdessen die anstehenden Karten zum Durchblättern zeigen lassen.",
    ],
  },
  {
    id: "abrufen", gruppe: "lernen",
    frage: "Was macht das Abrufen besonders?",
    antwort: [
      "Abrufen ist der einzige Modus, der den Lernplan bewegt: Nur hier entscheidet sich, wann eine Karte wiederkommt.",
      "Der Ablauf ist immer gleich: Frage sehen, die Antwort tippen, sagen wie sicher du bist (das deckt auf) und selbst bewerten. Unter Einstellungen → Lernen lässt sich die alte Reihenfolge wählen, mit der Einschätzung vor dem Antworten. Das Tippen zwingt dich, die Antwort wirklich hervorzuholen, statt sie nur wiederzuerkennen.",
      "Die Sicherheit vorher zeigt dir mit der Zeit, ob dein Gefühl stimmt: Wie oft war „sicher“ wirklich richtig? Das steht unter Mehr → Einschätzung.",
      "Die Note gibst du selbst, auch wenn die getippte Antwort Zeichen für Zeichen stimmt. Ehrlich bewerten ist Teil des Lernens.",
    ],
  },
  {
    id: "bewerten", gruppe: "lernen",
    frage: "Was bedeuten Nochmal, Schwer, Gut und Leicht?",
    antwort: [
      "Nochmal: nicht gewusst. Die Karte kommt in dieser Sitzung wieder und bald darauf erneut.",
      "Schwer: gewusst, aber mit Mühe. Der nächste Abstand wächst nur wenig.",
      "Gut: gewusst. Der Normalfall.",
      "Leicht: sofort und mühelos. Der Abstand wächst deutlich.",
      "Verklickt? Zehn Sekunden lang steht unten „Rückgängig“.",
    ],
  },
  {
    id: "rundengroesse", gruppe: "lernen",
    frage: "Wie groß ist eine Runde beim Abrufen?",
    antwort: [
      "Es gibt Klein (5 Karten), Mittel (10), Groß (20) und Frei. Das Abrufen beginnt gleich mit der zuletzt gewählten Größe; ändern lässt sie sich im „···“ oben rechts. Vor der ersten Antwort gilt die neue Größe sofort, danach für die nächste Runde.",
      "Karten, die du falsch hattest, kommen obendrauf: Eine kleine Runde hat fünf verschiedene Karten plus ihre Wiedervorlagen.",
      "Frei nimmt alles, was ansteht. Ist alles durch, fragt Anchor, ob du mit neuen Karten weitermachen oder Karten vorziehen willst. Vorgezogene zählen als Übung und verschieben keinen Termin.",
      "Am Ende jeder Runde geht es mit „Noch eine Runde“ weiter; dort lässt sich die Größe auch wählen (Tasten 1 bis 4). Ist nichts mehr fällig oder die Tagesportion geschafft, heißt das Ende „Für heute fertig“, und Enter beendet den Tag.",
    ],
  },
  {
    id: "wiedervorlage", gruppe: "lernen",
    frage: "Warum kommt eine Karte in derselben Sitzung wieder?",
    antwort: [
      "Was falsch war, kommt nach ein paar anderen Karten noch einmal („noch einmal“). Wie viele dazwischen liegen, richtet sich danach, wie schnell du in diesem Stapel sonst bist.",
      "Dazu läuft eine Uhr: Ist seit dem Fehler etwa eine Minute vergangen (ohne „Spätere Wiedervorlage“ 40 Sekunden) und lagen mindestens drei (zwei) andere Karten dazwischen, kommt die Karte gleich als nächste.",
      "Was du zwar richtig, aber deutlich langsamer als sonst wusstest, kommt einmal später zur Festigung („zur Festigung“). Das zählt als Übung.",
      "Gemessen wird die Zeit vom Erscheinen der Karte bis zum Aufdecken; Zeit, in der Anchor im Hintergrund war, zählt nicht.",
      "Ist eine Karte in einer Sitzung viermal falsch, steht sie am Ende als Problemkarte da. Oft hilft es, sie umzuformulieren oder in zwei Karten zu teilen.",
    ],
  },
  {
    id: "auswahl", gruppe: "lernen",
    frage: "Kann ich auswählen, welche Karten drankommen?",
    antwort: [
      "Du wählst das Fach, darin Ordner oder einzelne Stapel. Welche Karten drankommen, entscheidet der Plan.",
      "Der Grund: Beim Anblick der Vorderseite fühlt man sich fast immer sicherer, als man ist. Wer selbst auswählt, übt am liebsten, was schon sitzt.",
      "Stoff, der gar nicht geprüft wird, nimmst du heraus (siehe „Kommt nicht dran“).",
    ],
  },
  {
    id: "kommt-nicht-dran", gruppe: "lernen",
    frage: "Was heißt „Kommt nicht dran“?",
    antwort: [
      "„Kommt nicht dran“ an einer Karte, im Stapel oder direkt beim Abrufen, nimmt sie aus dem Abrufen und aus den Übungen. Sie zählt nirgends mehr mit, ihr Lernstand bleibt erhalten.",
      "Gedacht ist es für Stoff, der nicht geprüft wird, nicht für „kann ich schon“. Ob eine Karte sitzt, entscheidet das Abrufen.",
      "Zurückholen: im Stapel ganz unten auf „Karten kommen nicht dran“ und dann auf „Wieder lernen“.",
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
      "Durchblättern wie mit echten Karten: antippen dreht die Karte um, danach sagst du „Weiß ich“ oder „Noch üben“.",
      "Am Handy wischen: nach rechts weiß ich, nach links noch üben, nach oben gewusst, aber mit Mühe. Am PC: Leertaste dreht, Pfeil hoch weiß ich, Pfeil runter noch üben, M mit Mühe.",
      "Mit Mühe Gewusstes kommt in der Runde nicht noch einmal. Am Ende fragt die App, ob du diese Karten wiederholen willst — neben den nicht gewussten, auf Wunsch auch beide zusammen.",
      "Was du nicht wusstest oder nur langsam, kommt in derselben Runde wieder. „Zufällig je Karte“ fragt mal die Vorder-, mal die Rückseite.",
      "In die falsche Richtung gewischt? Zehn Sekunden lang steht unter den Knöpfen „Rückgängig“ (am PC Taste Z). Am Ende der Runde nimmt „Nur die nicht gewussten“ genau die Karten, deren letzte Antwort „Noch üben“ war.",
      "Selbstlauf (Uhr oben rechts): Die Karten drehen sich von allein um und blättern weiter. Wie lange die Vorderseite steht, richtet sich nach der Länge der Antwort, der Balken über der Karte zeigt die restliche Zeit. Ruhig, Normal oder Zügig stellen das Tempo ein. Bewerten kannst du jederzeit; wer die Antwort in der Zeit nicht weiß, sagt „Noch üben“.",
      "Karteikarten sind eine Übung: Sie füllen deine Lernzeit, verschieben aber keinen Termin. Dafür ist das Abrufen da.",
    ],
  },
  {
    id: "lernmodus", gruppe: "lernen",
    frage: "Wie ist der Lernmodus aufgebaut?",
    antwort: [
      "Lernen läuft wie bei Quizlet in einer Sitzung, bis alles sitzt. Jede Karte durchläuft drei Stufen: erst erkennen (Auswahl oder wahr/falsch), dann schreiben, dann gilt sie als gemeistert.",
      "Falsch heißt eine Stufe zurück, und die Karte kommt am Ende der Runde noch einmal. Gelernt wird in Runden, zwischen den Runden siehst du, wie weit du bist.",
      "Wer aufhört, macht später dort weiter. Wie viele Fragen eine Runde hat, steht in den Einstellungen unter Lernen.",
      "Auch Lernen ist eine Übung und verschiebt keine Termine.",
    ],
  },
  {
    id: "uebung", gruppe: "lernen",
    frage: "Warum zählen die Übungen nicht für den Plan?",
    antwort: [
      "Karteikarten, Lernen, Schreiben, Test, Zuordnen und Meteor zeigen dir die Antwort oft schon an oder lassen sie wiedererkennen. Das schadet nicht, sagt aber wenig darüber, ob du sie in der Prüfung abrufen kannst.",
      "Darum bewegt nur das Abrufen die Termine. Die Übungen zählen trotzdem zur Lernzeit und zur Strähne.",
    ],
  },

  /* --------------------------- Karten und Stapel ------------------------- */
  {
    id: "umordnen", gruppe: "karten",
    frage: "Wie ordne ich Karten um?",
    antwort: [
      "Im Stapel: am Handy eine Karte kurz gedrückt halten und ziehen, am PC anfassen und ziehen. Das geht auch unter eine andere Überschrift.",
      "Umordnen geht nur, wenn „Der Reihe nach“ gewählt ist und nicht nur die markierten Karten zu sehen sind.",
      "Beim Bearbeiten genauso: die Karte an ihrem Griff anfassen und an die neue Stelle ziehen.",
    ],
  },
  {
    id: "klausuren", gruppe: "karten",
    frage: "Wie lege ich Klausuren an und ordne ihnen Stapel zu?",
    antwort: [
      "Im Fach unter „Klausuren“ auf „+ Klausur“: Name, Datum und was drankommt. Kreuzt du nichts an, gehört das ganze Fach dazu.",
      "Du kannst Ordner ankreuzen (sie bringen ihre Unterordner mit) und einzelne Stapel. Ein Ordner darf zu mehreren Klausuren gehören.",
      "Die nächste Klausur ist der Prüfungstermin des Fachs: Startseite, „Reicht die Zeit?“ und der Endspurt richten sich danach. Der Endspurt nimmt dann nur die Stapel dieser Klausur.",
      "An den Stapeln steht „Klausur in 6 Tagen“. Nach dem Klausurtag verschwindet die Marke, die Stapel bleiben ganz normal im Plan.",
    ],
  },
  {
    id: "sortieren", gruppe: "karten",
    frage: "Wie sortiere ich meine Stapel?",
    antwort: [
      "Im Reiter „Stapel“ über der Liste: zuletzt geändert, Name, Anzahl Karten, zuletzt gelernt, erstellt, fällig oder Klausur. Die Wahl merkt sich das Gerät.",
      "Bei „Fällig“ und „Klausur“ kommen alle Stapel als eine Liste, auch aus Unterordnern, damit das Dringende wirklich oben steht.",
    ],
  },
  {
    id: "erstellen", gruppe: "karten",
    frage: "Wie lege ich etwas Neues an?",
    antwort: [
      "Über das Plus oben rechts bei Fächern und Stapeln, am PC auch mit Alt und E.",
      "Dort: ein neuer Stapel (selbst geschrieben, aus einer Datei, aus Bild, Text oder Quizlet), ein Ordner mit seinem Fach, eine Klausur oder ein Fach. Stehst du gerade in einem Fach oder Ordner, gehört das Neue gleich dazu. Das Plus über der Kartenliste eines Stapels holt neue Karten in diesen Stapel. Fächer ordnest du auf der Fächerseite um: am PC mit der Maus ziehen, am Telefon kurz halten und ziehen.",
    ],
  },
  {
    id: "navigation", gruppe: "karten",
    frage: "Wie komme ich zurück?",
    antwort: [
      "Auf jeder Seite, in die du hineingegangen bist, steht oben links der runde Zurück-Knopf — auch im Abrufen und in den Übungen. Er führt dorthin, wo du herkamst.",
      "Dazu gibt es die Pfeile zurück und vor (unten in der Mitte oder unter dem Logo, einstellbar unter Aussehen). Zurück endet an der Startseite.",
    ],
  },
  {
    id: "lueckentext", gruppe: "karten",
    frage: "Wie lege ich einen Lückentext an?",
    antwort: [
      "Im Editor bei der Karte „Lückentext“ wählen. Dann den ganzen Satz vorn eintippen, das Wort markieren, das fehlen soll, und auf „Lücke“ tippen. Es steht dann in doppelten geschweiften Klammern: Wasser zerfällt in {{Wasserstoff}} und Sauerstoff. Am PC kannst du die Klammern auch selbst tippen.",
      "Ein Satz darf mehrere Lücken haben. Jede wird einzeln abgefragt und einzeln geplant; die anderen bleiben dabei sichtbar. Unter dem Feld siehst du den Satz mit nummerierten Lücken.",
      "Noch einmal auf „Lücke“ tippen, während der Zeiger in einer Lücke steht, macht sie wieder zu gewöhnlichem Text.",
      "Das Feld hinten ist beim Lückentext freiwillig: Was dort steht, erscheint nach dem Aufdecken als Zusatz.",
    ],
  },
  {
    id: "datei", gruppe: "karten",
    frage: "Wie mache ich aus einer Datei Karten?",
    antwort: [
      "Über + → Neuer Stapel → Aus Datei. Anchor liest PDF, Word, PowerPoint, Excel, OpenDocument (LibreOffice), Text und Markdown. Pages und Keynote vorher als Word oder PDF exportieren; eingescannte Blätter gehen über „Aus Bild“.",
      "Danach wählst du, was daraus wird. Als Liste: je Zeile eine Karte, etwa aus einer Vokabeltabelle. Überschriften als Fragen: jede Überschrift ein Entwurf mit dem Text darunter als Auszug, die Rückseite schreibst du selbst. Mit Sprachmodell: Es schlägt Vorderseiten vor, die Rückseiten schreibst du ebenfalls selbst.",
      "Fertige Karten aus einem Fließtext gibt es mit Absicht nicht. Beim Formulieren der Rückseite lernst du schon, beim Übernehmen nicht.",
      "Die Datei bleibt auf dem Gerät. Nur wenn du ein Sprachmodell eines Anbieters eingerichtet hast und diesen Weg wählst, geht der Text dorthin; vorher siehst du genau, was gesendet wird.",
    ],
  },
  {
    id: "quizlet", gruppe: "karten",
    frage: "Wie hole ich einen Stapel aus Quizlet?",
    antwort: [
      "Am PC: Den Knopf „Nach Anchor“ einmal in die Favoritenleiste von Edge ziehen. Danach auf der Quizlet-Seite des Stapels darauf klicken, und die Karten landen in Anchor.",
      "Am iPhone: auf Quizlet alle Karten markieren, kopieren und in Anchor bei „Karten aus Quizlet“ einfügen. Oder die Seite des Stapels als Datei (PDF) sichern und dort einlesen.",
      "Ein bloßer Link reicht leider nicht, Quizlet sperrt das Auslesen von außen.",
    ],
  },
  {
    id: "tasten", gruppe: "karten",
    frage: "Welche Tasten gibt es am PC?",
    antwort: [
      "Abrufen: 1, 2, 3 für sicher, unsicher, keine Ahnung. Leertaste oder Enter deckt auf. Danach 1 bis 4 für Nochmal, Schwer, Gut, Leicht. Z nimmt die letzte Bewertung zurück, S setzt den Stern, E bearbeitet die Karte. Bei der Einschätzung führt die Rücktaste zurück zur Antwort.",
      "Rundengröße: 1 bis 4 für Klein, Mittel, Groß, Frei.",
      "Karteikarten: Leertaste dreht, Pfeil hoch weiß ich, Pfeil runter noch üben, Pfeil rechts weiter.",
      "Im Abrufen, in den Karteikarten und beim Bearbeiten zeigt das Menü „···“ oben rechts unter „Tastenkürzel“ alle Kürzel; im Abrufen und in den Karteikarten öffnet auch die Taste ? die Übersicht.",
    ],
  },

  /* -------------------------------- Punkte ------------------------------- */
  {
    id: "lernzeit", gruppe: "rueckblick",
    frage: "Was zählt als Lernzeit?",
    antwort: [
      "Gezählt wird nur, solange du beim Abrufen, Üben oder Schreiben von Karten wirklich etwas tust und die App vorn ist. Nach eineinhalb Minuten ohne Tippen steht die Uhr, das nächste Tippen setzt sie fort.",
      "Abrufe sind nur, was du im Abrufen bewertet hast. Übungen zählen zur Zeit, aber nicht zu den Abrufen.",
      "Eine Linie steht für einen Tag, eine Woche oder einen Monat. Zieh mit dem Finger darüber, dann steht oben, was in der Zeit war.",
    ],
  },
  {
    id: "einschaetzung", gruppe: "rueckblick",
    frage: "Was sagt mir die Einschätzung?",
    antwort: [
      "Vor dem Aufdecken sagst du, wie sicher du dir bist. Hier steht, wie oft du es dann wirklich wusstest.",
      "Im besten Fall hängt „Sicher“ tief und „Keine Ahnung“ kurz. Sind alle drei Linien etwa gleich lang, sagt dein Gefühl noch wenig aus. Horch dann genauer hin, ehe du aufdeckst.",
      "Wer nach dem Antworten einschätzt, hat es leichter als davor. Beides steht darum getrennt.",
      "Was zu schnell beantwortet ist, um gelesen zu sein, wird festgehalten, zählt aber weder für den Plan noch für die Tage in Folge.",
    ],
  },
  {
    id: "behalten", gruppe: "rueckblick",
    frage: "Wie wird gemessen, was ich behalte?",
    antwort: [
      "Gemessen, nicht geschätzt: Wie oft wusstest du eine Karte noch, wenn sie nach einem Tag, einer Woche oder einem Monat wiederkam?",
      "Dass es mit der Zeit weniger wird, ist eingeplant, deshalb kommen die Karten wieder. Fällt es unter zwei Drittel, stell im Fach unter den drei Punkten ein, dass du mehr behalten willst.",
    ],
  },
  {
    id: "auswertung", gruppe: "rueckblick",
    frage: "Wie wird verglichen, ob eine Lernregel hilft?",
    antwort: [
      "Verglichen werden deine Abrufe, bei denen eine Regel galt, mit denen, bei denen sie nicht galt. Ab 30 Antworten je Seite gibt es ein Urteil.",
      "„Wirkt“ steht da nur, wenn der Unterschied zu groß für einen Zufall ist: Die Bereiche, in denen die wahren Werte mit 95 % liegen, überschneiden sich dann nicht.",
      "Es bleibt ein Vergleich von vorher und nachher. Eine Klausurzeit oder ältere Karten verändern die Zahlen mit.",
      "Ein- und ausschalten kannst du jede Regel unter Einstellungen → Lernen → Lernregeln.",
    ],
  },
  {
    id: "planer", gruppe: "rueckblick",
    frage: "Wie passt sich der Planer an mich an?",
    antwort: [
      "Der Planer schätzt, wann du eine Karte vergisst, und legt sie dir kurz vorher wieder vor. Anfangs rechnet er mit Werten, die aus vielen Millionen Wiederholungen anderer stammen.",
      "Ab 300 Wiederholungen an späteren Tagen lässt sich aus deinen eigenen ablesen, wie schnell du vergisst. Gerechnet wird an vier von fünf Abfragen, geprüft an der fünften. Nur wenn die neuen Werte dort besser vorhersagen, empfiehlt Anchor sie.",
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
    id: "ziele", gruppe: "punkte",
    frage: "Wie werden das Abi-Ziel und „was ich noch brauche“ gerechnet?",
    antwort: [
      "Das Abi hat höchstens 900 Punkte. Anchor rechnet grob: Jedes Halbjahr bringt seinen Schnitt × 10 ein (höchstens 150), die Prüfungen deinen Schnitt × 20 (höchstens 300). Einbringungspflichten und doppelt zählende Kurse kennt die Rechnung nicht.",
      "Die Leiste: voll ist, was deine Halbjahre schon einbringen. Rot dahinter liegt, was mit den eingetragenen Punkten selbst im besten Fall nicht mehr zu holen ist. Blass ist die Hochrechnung, wenn es so weitergeht. Der Strich ist dein Ziel.",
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
      "Zieh eine Säule hoch oder runter: Schnitt und Abi rechnen sofort mit. Das geht mit jedem Fach, im Fach mit jeder Leistung und unter „Abi“ mit jedem Halbjahr. „Zurücksetzen“ oder das Verlassen der Seite nimmt es zurück.",
      "„Was brauche ich?“ stellt im Fach eine gestrichelte Säule für die nächste Leistung dazu. Sie beginnt bei der kleinsten Punktzahl, mit der das Fach eine Stufe steigt.",
      "Mit der Tastatur: eine Säule anwählen, dann Pfeil hoch und runter. Enter öffnet das Fach.",
      "Ausprobiertes wird nie gespeichert. Eingetragen ist nur, was über „Punkte eintragen“ kommt.",
    ],
  },
  {
    id: "sorten", gruppe: "punkte",
    frage: "Wie lege ich Test, Klassenarbeit oder GFS an?",
    antwort: [
      "Im Fach über die drei Punkte, „Sorten und genaue Gewichte“: Jede Sorte hat ein Gewicht, das für alle Leistungen dieser Sorte gilt. Eine weitere, etwa GFS, legst du bei ihrer Art an.",
      "Beim Eintragen wählst du die Sorte mit einem Tipp. Zählt eine einzelne Leistung anders, tippst du sie später an: Unter „Name und Gewicht“ bekommt sie ihr eigenes.",
      "Bezeichnungen zählen sich selbst: Klassenarbeit 1, Test 2. Ein eigener Name geht trotzdem.",
      "„Für alle Fächer“ bei der Gewichtung setzt dieselben Sorten im ganzen Halbjahr.",
    ],
  },
  {
    id: "faecher-uebernehmen", gruppe: "punkte",
    frage: "Wie übernehme ich meine Fächer ins nächste Halbjahr?",
    antwort: [
      "Oben das leere Halbjahr antippen, dann „Fächer übernehmen“. Angeboten werden die Fächer der anderen Halbjahre und deine Lernfächer, zum Ankreuzen. Später geht es über die drei Punkte.",
      "Mit kommen Name, Sorten, Gewichte und die Verknüpfung zum Lernfach, keine Punkte.",
    ],
  },

  /* ---------------------- Stimme, Erinnerung, Geräte --------------------- */
  {
    id: "stimmen", gruppe: "geraete",
    frage: "Wie bekomme ich eine gute Vorlesestimme?",
    antwort: [
      "Anchor nimmt automatisch die beste Stimme, die auf dem Gerät liegt. Unter Einstellungen → Stimme kannst du je Sprache eine andere wählen und probehören.",
      "Am PC: In Microsoft Edge gibt es natürliche Stimmen, gratis. Sie brauchen eine Internetverbindung; ohne Netz liest Anchor mit der Stimme des Geräts.",
      "Am iPhone: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Sprache wählen, dort eine Stimme mit „Erweitert“ oder „Premium“ laden. Danach Anchor neu öffnen.",
    ],
  },
  {
    id: "erinnerung", gruppe: "geraete",
    frage: "Wie kommen Erinnerungen aufs iPhone?",
    antwort: [
      "Am zuverlässigsten über die App Kurzbefehle: Unter Einstellungen → Erinnerung steht Schritt für Schritt, wie du die Automation anlegst. Sie fragt zu deinen Zeiten, ob etwas fällig ist, und meldet sich nur dann.",
      "Zeiten stellst du je Wochentag ein, auch mehrmals am Tag.",
    ],
  },
  {
    id: "cloud", gruppe: "geraete",
    frage: "Wie bleiben iPhone und PC auf demselben Stand?",
    antwort: [
      "Über die Cloud: unter Einstellungen → Cloud und Geräte auf beiden Geräten mit demselben Konto anmelden. Danach gleicht Anchor von selbst ab.",
      "Ohne Cloud bleibt alles auf dem Gerät. Eine Sicherung als Datei gibt es unter Daten und Sicherung.",
    ],
  },
  {
    id: "datenschutz", gruppe: "geraete",
    frage: "Wer kann meine Karten und Punkte sehen?",
    antwort: [
      "Ohne Cloud niemand außer dir: Alles liegt nur im Browser dieses Geräts. Die App selbst schickt nichts irgendwohin.",
      "Mit Cloud liegen deine Daten im Supabase-Projekt, dessen Adresse du eingetragen hast. Andere Konten im selben Projekt sehen sie nicht, das regeln die Zeilenregeln der Datenbank. Wer das Projekt angelegt hat, kann aber in dessen Verwaltung alles lesen, auch deine Punkte. Wenn dir jemand aus der Klasse seine Adresse gibt, gilt das für ihn.",
      "Wer das nicht will, legt ein eigenes kostenloses Projekt an (Anleitung unter Einstellungen → Cloud) oder bleibt ohne Cloud und sichert ab und zu als Datei.",
      "Ein Sprachmodell bekommt nur, was du ihm ausdrücklich schickst, und nur, wenn du eines eingerichtet hast. Schlüssel für Sprachmodell und Cloud stehen weder in Sicherungsdateien noch im Abgleich.",
      "Gib Sicherungsdateien nicht weiter: Sie enthalten alle Karten, die ganze Lerngeschichte und die Punkte.",
      "Dein Konto löschst du selbst unter Einstellungen → Cloud → Konto löschen. Dann ist alles weg, was davon in der Cloud lag; auf deinen Geräten bleibt es, bis du dort die Daten löschst.",
    ],
  },
  {
    id: "einladen", gruppe: "geraete",
    frage: "Wie gebe ich Anchor an jemanden aus der Klasse weiter?",
    antwort: [
      "Ohne Cloud: Schick einfach die Adresse der App. Jeder lernt dann auf seinem eigenen Gerät, und niemand sieht etwas vom anderen.",
      "Mit deiner Cloud: Ein Konto anlegen kann nur, wer eingeladen ist. Trag unter Einstellungen → Cloud bei „Einladungen“ die E-Mail-Adresse ein. Dann „Auf anderes Gerät übertragen“: Den Verweis bekommt die Person, öffnet ihn, legt mit genau dieser Adresse ihr Konto an und bestätigt es über die Mail.",
      "Bedenke: Als Besitzer des Projekts könntest du in der Verwaltung von Supabase ihre Daten sehen. Sag das dazu. Wer das nicht möchte, legt ein eigenes Projekt an oder bleibt ohne Cloud.",
      "„Einladungen“ erscheint nur bei dem, der das Projekt verwaltet, und erst, wenn dort wolke.sql in Fassung 7 ausgeführt ist.",
    ],
  },
  {
    id: "minimal", gruppe: "geraete",
    frage: "Wo sind die Erklärtexte hin?",
    antwort: [
      "Bedienhinweise stehen nur noch hier. Mit „Minimal“ unter Einstellungen → Aussehen blendest du auch die übrigen Erklärtexte aus, und die Zeichen werden einheitlich.",
      "Das kleine „?“ an einer Stelle führt immer zur passenden Frage.",
    ],
  },
];

export const frageMit = (id) => FRAGEN.find((f) => f.id === id) || null;
