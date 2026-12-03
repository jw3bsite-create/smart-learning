# Bewertung am PC, Rundenende, Reaktionsnamen

Stand: 3.12.2026 · erledigt

## Wünsche

1. „Kannst du die Entscheidung weiter hoch machen?“ – am PC lag die
   Bewertung ganz unten am Fenster, weit weg von Frage und Lösung.
2. „Enter soll beim Abrufen am PC direkt noch eine Runde machen, und ich will
   in dem Fenster auch die Größe der Sitzung anpassen können.“
3. Bei der Reaktionsgleichung hinschreiben, was reagiert und zu was.
4. Ein Prompt für eine normale Sitzung, der einen Aufgabenpool als Datei
   erstellt → `notizen/Skripte/Prompt Aufgabenpool Reaktionsgleichungen.md`.

## Umgesetzt

- **Knopfzone am PC im Fluss** (CLAUDE.md 145): Unter der Lösung statt am
  Fensterrand, klebt nur unten, wenn die Seite länger ist als das Fenster.
  Am Telefon unverändert (Daumen).
- **Rundenende** (CLAUDE.md 146): Größenwahl Klein/Mittel/Groß/Frei direkt
  über „Noch eine Runde“ (zeigt die Kartenzahl), Tasten 1–4 wählen, Enter
  startet. Sperre von 700 ms und keine gehaltenen Tasten, damit die letzte
  Bewertung per Enter nicht gleich die nächste Runde startet.
- **Reaktionsgleichung** (CLAUDE.md 147): Titel über der Gleichung („Natrium
  in Wasser“), darunter „Natrium + Wasser → Natriumhydroxid + Wasserstoff“.
  Das fehlende Teilchen bleibt „?“, bis gelöst oder aufgegeben.
  `aufgabePruefen` prüft geschickte Aufgaben.

## Geprüft

719 Prüfungen, Lint, Oberflächentest; am PC-Maß (1600 × 950) im Browser:
Zone direkt unter der Lösung, Rundenende mit Taste 3 → Groß, Enter → 1 / 20.

## Offen

- Den Pool, wenn er da ist, prüfen und in `AUFGABEN` übernehmen. Danach
  überlegen, ob `thema`/`stufe` die Auswahl steuern sollen.

## Nachtrag: Bewertung lag über „Karte bearbeiten“

Gemeldet mit Bildschirmfoto: Am PC lag die Bewertungsleiste mitten über dem
Dialog „Karte bearbeiten“. Ursache: Der Dialog steht im Frageblock, und der
bildet wegen des Seitenübergangs eine eigene Ebene. Behoben, indem jeder
Dialog direkt an die Seite gehängt wird (Portal, CLAUDE.md 150). Am PC-Maß
geprüft: In der Mitte der Leiste liegt jetzt der Dialog.
