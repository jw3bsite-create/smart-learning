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
      "Die Sicherheit vorher zeigt dir mit der Zeit, ob dein Gefühl stimmt: Wie oft war „sicher“ wirklich richtig? Das steht unter Kalibrierung.",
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
      "Stoff, der gar nicht geprüft wird, nimmst du mit dem Haken heraus (siehe „Kommt nicht dran“).",
    ],
  },
  {
    id: "kommt-nicht-dran", gruppe: "lernen",
    frage: "Was heißt „Kommt nicht dran“?",
    antwort: [
      "Der Haken an einer Karte, in der Stapelansicht oder direkt beim Abrufen, nimmt sie aus dem Abrufen und aus den Übungen. Sie zählt nirgends mehr mit, ihr Lernstand bleibt erhalten.",
      "Gedacht ist er für Stoff, der nicht geprüft wird, nicht für „kann ich schon“. Ob eine Karte sitzt, entscheidet das Abrufen.",
      "Zurückholen: in der Stapelansicht noch einmal auf den Haken an der Karte.",
    ],
  },
  {
    id: "ruhen", gruppe: "lernen",
    frage: "Was heißt „Stapel ruhen lassen“?",
    antwort: [
      "Ein ruhender Stapel kommt eine Zeit lang nicht dran, etwa 50 Tage nach einer Klausur. Danach erinnert die Glocke oben rechts, und er kommt wieder in den Plan.",
      "Einstellen in der Stapelansicht über das Menü des Stapels: „Im Abrufen ruhen lassen …“.",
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
      "In der Stapelansicht: am Handy eine Karte kurz gedrückt halten und ziehen, am PC anfassen und ziehen. Das geht auch unter eine andere Überschrift.",
      "Umordnen geht nur, wenn die Liste nach „Eigene Reihenfolge“ sortiert ist und kein Filter an ist.",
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
      "Über den runden +-Knopf unten rechts (auf Start, Fächer und Stapel).",
      "Dort: ein neuer Stapel (selbst geschrieben, aus einer Datei, aus Bild, Text oder Quizlet), ein Ordner mit seinem Fach, eine Klausur oder ein Fach. Stehst du gerade in einem Fach, gehört das Neue gleich dazu. Fächer ordnest du auf der Fächerseite um: am PC mit der Maus ziehen, am Telefon kurz halten und ziehen.",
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
    id: "punkte-schnitt", gruppe: "punkte",
    frage: "Wie werden die Punkte gerechnet, was zählt wie?",
    antwort: [
      "Innerhalb einer Art (schriftlich, mündlich, praktisch) zählt jede Leistung mit dem Gewicht ihrer Sorte: Klassenarbeit 1 und Test 0,5 heißt, zwei Tests zählen so viel wie eine Klassenarbeit.",
      "Dann werden die Arten nach ihrem Gewicht zusammengefasst. Eine Art ohne Leistung zählt nicht mit, statt den Schnitt mit null zu drücken. Eine Leistung ohne Punkte („offen“) ebenso.",
      "Wie schriftlich und mündlich zueinander zählen, stellst du unten auf der Punkte-Seite für alle Fächer ein, etwa 2 : 1. Praktische Leistungen zählen dann wie mündliche. Zählt ein Fach anders, wählst du im Fach unter „Schriftlich zu mündlich“ ein eigenes Verhältnis (unter „Genauer, je Art“ auch praktisch extra); „Wie alle Fächer“ nimmt es wieder weg.",
      "Stehen Zeugnispunkte da, gelten sie statt der Rechnung.",
      "Für jedes Fach wird daraus eine ganze Zahl wie auf dem Zeugnis: ab ,5 aufgerundet, 12,5 sind also 13 Punkte. Halbjahresschnitt, Abi, Ziele und „nächste Arbeit“ rechnen mit dieser Zahl. Den genauen Schnitt zeigt die Seite daneben, wenn „Beides“ oder „Genau“ gewählt ist.",
      "Der Halbjahresschnitt ist der Durchschnitt aller Fächer mit Punkten, jedes zählt einmal. Der Schnitt über alles mittelt alle Halbjahresleistungen, nicht die vier Halbjahresschnitte.",
      "Umgerechnet wird mit Note = (17 − Punkte) / 3. Das ist nicht die Abiturnote: Die entsteht aus Block I und Block II mit Einbringungspflichten, und die kennt Anchor nicht.",
    ],
  },
  {
    id: "ziele", gruppe: "punkte",
    frage: "Wie werden das Abi-Ziel und „was ich noch brauche“ gerechnet?",
    antwort: [
      "Das Abi hat höchstens 900 Punkte. Anchor rechnet grob: Jedes Halbjahr bringt seinen Schnitt × 10 ein (höchstens 150), die Prüfungen deinen Schnitt × 20 (höchstens 300). Einbringungspflichten und doppelt zählende Kurse kennt die Rechnung nicht.",
      "Der volle Teil des Balkens ist, was deine Halbjahre schon einbringen. Der blasse Teil ist die Hochrechnung, wenn es mit deinem jetzigen Schnitt weitergeht. Der Strich ist dein Ziel.",
      "„Ab jetzt im Schnitt“ ist kein Wert je Arbeit, sondern der Schnitt über alles, was noch offen ist: das laufende Halbjahr (auch wenn schon Noten darin stehen), die Halbjahre danach und die Abiprüfungen. Die Prüfungen gehen mit demselben Schnitt ein, als zählten sie wie zwei Halbjahre.",
      "„In diesem Halbjahr brauchst du …“ ist das Ziel des laufenden Halbjahres. Folgt es deinem Abi-Ziel, ist es derselbe Wert. Darunter stehen alle vier Halbjahre mit ihrem Ziel. Die Abiturnote zu Punkten: 17/3 − Punkte/180.",
      "Bei Fächern ohne Note steht, was sie im Schnitt bringen müssen. Reichen selbst 15 P nicht, steht da, welchen Halbjahresschnitt du mit 15 P überall höchstens erreichst.",
      "Die Halbjahresziele folgen von selbst deinem Abi-Ziel: Jedes Halbjahr bekommt den Schnitt, den du ab dort bis zum Abi brauchst, die früheren Halbjahre eingerechnet. Ein eigenes Ziel kannst du trotzdem setzen; „Automatisch“ im Dialog holt die Rechnung zurück.",
      "Im Halbjahr: Fächer ohne Note zeigen, wie viel sie im Schnitt bringen müssen, damit das Halbjahr aufs Ziel kommt. Fächer, die darüber liegen, gleichen aus. Fächer mit Noten zeigen, welche Punktzahl die nächste Klassenarbeit braucht, damit das Fach selbst aufs Ziel kommt.",
      "Rot direkt hinter dem gefüllten Teil: deine verschenkten Punkte, also was mit den eingetragenen Noten selbst im besten Fall nicht mehr zu holen ist, aufs Halbjahr umgelegt (fürs Abi × 10). Fächer ohne Note verschenken noch nichts.",
      "Im Fach unter „Noch ausstehend“ trägst du ein, wie viele Leistungen noch kommen (zum Beispiel 2 Klassenarbeiten oder 1 GFS). Dann rechnen die verschenkten Punkte und „nächste Klassenarbeit“ damit; ohne Eintrag gilt das Fach als so, wie es steht.",
      "Auf der Startseite stehen nur Zahlen und Balken. Ein Tipp darauf zeigt die Sätze dazu.",
      "Alles ist ein Richtwert zur Orientierung, nicht die Abiturnote.",
    ],
  },
  {
    id: "probe", gruppe: "punkte",
    frage: "Wie probiere ich aus, was eine Note mit meinem Schnitt macht?",
    antwort: [
      "Bei den Punkten oben neben der Überschrift das Würfel-Symbol antippen. Solange der Probe-Modus an ist, sind neu eingetragene Noten nur Probe: Sie stehen mit der Marke „Probe“ da und zählen in allen Schnitten, Zielen und Balken der Punkte-Seite mit.",
      "Nochmal tippen oder „Beenden“ löscht alle Probenoten wieder. In deinen echten Noten, im Abgleich und auf der Startseite tauchen sie nie auf.",
    ],
  },
  {
    id: "sorten", gruppe: "punkte",
    frage: "Wie lege ich Test, Klassenarbeit oder GFS an?",
    antwort: [
      "Im Fach unter „Klassenarbeit, Test & Co.“: Jede Sorte hat ein Gewicht, das für alle Leistungen dieser Sorte gilt. Mit dem Plus legst du weitere an, etwa GFS.",
      "Beim Eintragen wählst du die Sorte mit einem Antippen. „Andere“ gibt dir ein eigenes Gewicht.",
      "Bezeichnungen zählen sich selbst: Klassenarbeit 1, Test 2. Eine eigene Bezeichnung geht trotzdem.",
      "„Für alle Fächer dieses Halbjahres übernehmen“ setzt dieselben Sorten überall.",
    ],
  },
  {
    id: "faecher-uebernehmen", gruppe: "punkte",
    frage: "Wie übernehme ich meine Fächer ins nächste Halbjahr?",
    antwort: [
      "Oben auf „Übernehmen“, oder in einem leeren Halbjahr auf „Fächer übernehmen“. Angeboten werden die Fächer der anderen Halbjahre und deine Lernfächer, zum Ankreuzen.",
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
    id: "fassung", gruppe: "geraete",
    frage: "Was ist die alte Fassung?",
    antwort: [
      "Die Oberfläche vor der Neugestaltung vom 17. Dezember 2026. Sie liegt zum Vergleich neben der neuen, unter Einstellungen → Aussehen → Fassung.",
      "Beide arbeiten mit denselben Daten auf diesem Gerät: Karten, Lernstand, Punkte und Erscheinungsbild sind dieselben. Was du in der einen lernst, zählt auch in der anderen.",
      "Die alte Fassung bekommt keine neuen Funktionen mehr. Push-Erinnerungen richtest du in der neuen ein.",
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
