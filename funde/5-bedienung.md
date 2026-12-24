# Suchtrupp 5: Bedienung (24.12.2026)

Kennungen U1, U2 … (nicht mit B1 bis B11 aus der Feinschliff-Liste verwechseln).

## Schritte vom Start bis zum Ziel

Gezählt am gebauten Stand mit erfundenen Daten. „Tipp“ ist ein Antippen oder Klick, „Eingabe“ ein Feld, in das man schreibt.

| Ziel | Neu, iPhone | Neu, PC | Eingerichtet, iPhone | Eingerichtet, PC |
|---|---|---|---|---|
| Erste Karte vor Augen | 11 Tipps, 3 Eingaben | 10 Klicks, 1 Tab, 3 Eingaben | 0 (Startseite), 1 für groß | 0, 1 für groß |
| Neuer Stapel mit einer Karte | wie oben (Fach ist dabei) | wie oben | 6 Tipps, 2 Eingaben | Alt+N, 1 Klick, 1 Tab, 2 Eingaben |
| Eingetragene Note | 11 Tipps, 1 Eingabe | 11 Klicks, 1 Eingabe | 5 Tipps (4, wenn das Fach schon stimmt) | ebenso |

Bei „Neu“ zählen die zwei Tipps der Abiturfrage beim ersten Start mit. Wer „Beispiele ansehen“ wählt, sieht Karten schon nach 3 Tipps.

## Funde

### U1 Bei langen Formeln fehlt am Handy rechts ein Stück, ohne dass man es merkt
- **Was man davon merkt:** Eine lange Formel wird am rechten Rand abgeschnitten. Im Abrufen kann man sie zur Seite schieben, aber nichts weist darauf hin. Im Bild sieht der Rest wie eine vollständige, nur falsche Formel aus. In den Karteikarten kommt man an das Stück gar nicht heran, weil das Wischen zur nächsten Karte führt.
- **Beleg:** iPhone-Maß 390 × 844, Frage `Zeige: $\left(x^4+3x^3-5x^2+7x-11+x^{-1}+4x^{-2}\right)' = 4x^3+9x^2-10x+7$`. Gemessen: Platz 334 Punkte, Inhalt 450 Punkte. Die Schrift wird nur bis 22 verkleinert (`src/ui/Frage.jsx:29-36`), KaTeX bricht Klammerausdrücke nicht um, der Rest liegt außerhalb. In den Karteikarten ändert ein Wisch die Karte statt zu schieben. Nachstellen: `test-oberflaeche/_formel.mjs` und `_wisch.mjs`. Bilder: `bilder/u1-formel-abruf-rechts-abgeschnitten.png`, `bilder/u1-formel-karteikarten-abgeschnitten.png`. DESIGN.md sagt: „Abgeschnitten wird nichts.“
- **Wirkung:** 4 · **Aufwand:** mittel · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Passt eine Formel auch ganz klein nicht, die Formel als Ganzes weiter verkleinern, bis sie passt. Erledigt, wenn die Beispielfrage auf 320 und 390 Punkten vollständig zu sehen ist, im Abrufen und in den Karteikarten.

### U2 Am PC tut die Eingabetaste auf den Knöpfen beim Abrufen nichts
- **Was man davon merkt:** Wer mit der Tabulatortaste auf „Runde verlassen“, die drei Punkte, „noch 5“, „Sicher“ oder „Gut“ geht und Enter drückt, erlebt nichts. Die Knöpfe sehen ausgewählt aus und reagieren nicht. Die Zifferntasten und Escape gehen weiterhin.
- **Beleg:** Nachgestellt: Enter auf „Runde verlassen“, „Mehr zu dieser Karte“, „Unsicher“ und „Gut“ ändert nichts. Ursache: `src/modes/Abrufen.jsx:96` fängt Enter überall ab, und `src/ui/basis.jsx:695` unterdrückt dabei die normale Wirkung. Startseite (`Tagesfrage.jsx:192`) und Rundenende (`abrufen/Ende.jsx:52`) nehmen Knöpfe aus, die Runde nicht. Ebenso ohne Ausnahme und nur im Quelltext verfolgt: die Leertaste in den Karteikarten (`Karteikarten.jsx:89`) und Enter beim Buchstabieren (`Buchstabieren.jsx:102`). Nachstellen: `test-oberflaeche/_enter.mjs`, `_enter2.mjs`.
- **Wirkung:** 3 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Liegt der Fokus auf einem Knopf, gehören Enter und Leertaste dem Knopf. Erledigt, wenn sich eine Runde allein mit Tab und Enter spielen und verlassen lässt.

### U3 „Punkte eintragen“ in einem Fach führt nicht zu diesem Fach
- **Was man davon merkt:** Man steht im Fach GGK, tippt „Punkte eintragen“ und landet auf der allgemeinen Punkteseite ohne GGK. Tippt man dort wieder auf „Punkte eintragen“, ist Chemie vorausgewählt. Eine Note landet so leicht im falschen Fach. In der neuen App heißt es nach dem Anlegen von „Mathe“ an derselben Stelle „Noch keine Fächer“.
- **Beleg:** Hat das Fach im laufenden Halbjahr keinen Punkteeintrag, geht der Weg nur nach `/punkte` (`src/ui/faecher/Fach.jsx:113` und `:130`), das Fach wird nicht mitgegeben. Das Blatt wählt dann das zuletzt benutzte oder erste Fach (`src/ui/punkte/Uebersicht.jsx:104`). Nachstellen: `test-oberflaeche/_ggk.mjs`. Bilder: `bilder/u3-fach-ggk-knopf-punkte.png`, `bilder/u3-danach-blatt-chemie.png`, `bilder/u3-neue-app-punkte-kennt-fach-nicht.png`.
- **Wirkung:** 3 · **Aufwand:** klein · **Risiko für Daten:** ja (Eintrag beim falschen Fach möglich)
- **Vorschlag zur Behebung:** Das Fach mitgeben und, falls es im Halbjahr fehlt, gleich dafür übernehmen und das Eintragen öffnen. Erledigt, wenn der Knopf in GGK ein Blatt mit der Überschrift GGK zeigt.

### U4 Escape bei offenem Menü beendet am PC die ganze Runde
- **Was man davon merkt:** Man öffnet beim Abrufen die drei Punkte, überlegt es sich anders und drückt Escape. Das Menü geht zu, und man ist zugleich auf der Startseite.
- **Beleg:** Nachgestellt bei 1440 × 900: Menü offen, Escape, Adresse wechselt von `#/abrufen/alle` zu `#/start`. Das kleine Menü am PC ist kein Dialog; sein Escape (`src/ui/basis.jsx`, `Menue`) und das der Runde (`src/modes/Abrufen.jsx:98`) laufen beide. Regel 50 will, dass Escape nur dem Obersten gilt. Die Runde bleibt offen, es geht nichts verloren. Nachstellen: `test-oberflaeche/_enter2.mjs`.
- **Wirkung:** 2 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Das Menü in den Dialogstapel legen oder sein Escape anhalten. Erledigt, wenn der erste Druck nur das Menü schließt und der Fokus auf den drei Punkten steht.

### U5 Die Knöpfe zum Anfangen brauchen einen Tipp mehr, als sie versprechen
- **Was man davon merkt:** „Erstes Fach anlegen“ auf der Startseite legt nichts an, sondern zeigt die Fächerseite mit demselben Knopf noch einmal. „Ersten Stapel anlegen“ im leeren Fach fragt dann, ob man Stapel, Ordner, Klausur oder Fach will.
- **Beleg:** `src/ui/Startseite.jsx:97` geht nur nach `/faecher`; dort steht der Knopf erneut (`faecher/Brieftasche.jsx:135`). `faecher/Fach.jsx:99` und `:128` öffnen das allgemeine Blatt „Neu“. Durchgeklickt mit `test-oberflaeche/_neu.mjs`.
- **Wirkung:** 2 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Beide Knöpfe führen direkt zum Versprochenen. Erledigt, wenn der neue Weg zwei Tipps kürzer ist.

### U6 Der Bildschirmvorleser bekommt Formeln gar nicht zu hören
- **Was man davon merkt:** Mit VoiceOver wird aus „Wie leitet man x hoch n ab?“ nur „Wie leitet man ab?“. Betrifft nur, wer sich vorlesen lässt.
- **Beleg:** `src/ui/Formel.jsx:42` setzt `output: "html"`. KaTeX versteckt diese Ausgabe mit `aria-hidden="true"` vor dem Vorleser und liefert keine lesbare Zweitfassung. Im Zugänglichkeitsbaum der Stapelseite heißt der Knopf „Wie leitet man ab?“ (`test-oberflaeche/_aria.mjs`). Mit echtem VoiceOver nicht geprüft.
- **Wirkung:** 2 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** `output: "htmlAndMathml"`. Erledigt, wenn die Formel im Zugänglichkeitsbaum auftaucht und sich am Aussehen nichts ändert.

### U7 Lange Fachnamen verschwinden unter der Angabe rechts
- **Was man davon merkt:** In der Fächerliste läuft die rechte Angabe über den Namen. „Gemeinschaftskunde“ mit „Klausur in 21 Tagen“ endet bei „Gemeinschaf“. Auf 320 Punkten wird sogar „Deutsch“ angeschnitten.
- **Beleg:** `src/ui/stil/faecher.css:39-44`: Der Name darf fast die ganze Karte breit sein, die Angabe liegt mit Farbverlauf darüber. Nachstellen: `test-oberflaeche/_fach.mjs`, `_fach2.mjs`. Bild: `bilder/u6-fachname-verdeckt.png`.
- **Wirkung:** 1 · **Aufwand:** klein · **Risiko für Daten:** nein
- **Vorschlag zur Behebung:** Die Angabe kürzen (etwa „in 21 Tagen“) oder dem Namen nur den freien Platz geben. Erledigt, wenn die sechs Schulfächer auf 375 Punkten mit Klausurangabe ganz lesbar sind.

## Geprüft und in Ordnung

- Alle Wege bei 390, 320 („Groß“, hell), Querformat 844 × 390 und PC: kein waagerechtes Überlaufen mit gewöhnlichen Inhalten, keine Fehlermeldungen, keine Knöpfe ohne Namen.
- Leere App und unbekannte Adressen: jede Seite sagt, was hier stehen wird.
- Kontrast dunkel und hell (gerechnet auf 21 Seiten): nichts Auffälliges außer dem absichtlich blassen Platzhalter beim Abitur.
- Sichtbarer Fokus auf den Hauptseiten; große Blätter (Dialoge) halten den Fokus, schließen mit Escape und geben ihn zurück.
- Neuladen behält die Seite; Zurück im Browser schließt ein offenes Blatt mit.
- Blätter bei 320 × 568 und quer: alles durch Scrollen erreichbar.
- Weniger Bewegung wird im Stil und in den Skripten beachtet (im Quelltext geprüft).
- Lange Wörter, Netzadressen und Summenformeln in Karten brechen um (Ausnahme U1).

## Für andere Bereiche

- Karten: `$$…$$` wird nicht als Formel verstanden; es bleiben Dollarzeichen neben der Formel stehen (`test-oberflaeche/_lang2.mjs`).

## Nicht prüfbar oder nicht belegt

- Safari auf dem echten iPhone, VoiceOver, die Bildschirmtastatur, das Zurückwischen und die Schriftgröße des Geräts.
- Nicht belegt als Alltagsfall: Mit einem 80 Zeichen langen Fachnamen ohne Leerzeichen lässt sich die Stapelseite waagerecht schieben (661 statt 390 Punkte).
- Kleine Tippflächen: die Punktesäulen sind 32 Punkte breit (bei 320 Punkten 28, die eingeklammerte 19). Bei neun Fächern nebeneinander kaum anders möglich.
