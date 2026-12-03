# Planer an eigene Daten anpassen

Stand 3.12.2026 · Code: `src/core/optimierer.js`, Seite `#/auswertung`

## Idee

FSRS plant mit 21 Parametern, deren Vorgaben aus Millionen fremder
Wiederholungen stammen. Aus der eigenen Historie lässt sich ablesen, wie
schnell *ich* *diesen* Stoff vergesse.

## Wie gerechnet wird

1. Jede Abfrage (Karte + Richtung) als Folge echter Abrufe, Abstände in
   Lerntagen (4-Uhr-Grenze).
2. Für jede Wiederholung an einem späteren Lerntag sagt FSRS ein R voraus;
   Log-Verlust gegen „gewusst“ (nicht „Nochmal“).
3. Mustersuche je Parameter (ohne neue Abhängigkeit, mit `next_state` und
   `forgetting_curve` aus ts-fsrs), Parameter in den FSRS-Grenzen, dazu ein
   Zug zurück zu den Vorgaben — je weniger Daten, desto stärker.
4. Jede fünfte Abfrage rechnet nicht mit (Prüfmenge). **Empfohlen** nur, wenn
   der Verlust dort sinkt.
5. Übernehmen per Knopf → `einstellungen.planerParameter`, wirkt ab der
   nächsten Bewertung jeder Karte. „Zurück zu den Vorgaben“ jederzeit.

## Probe

Simulierter Lerner, der dreimal so schnell vergisst wie die Vorgaben
annehmen (400 Karten): Vorhersagefehler an der Prüfmenge 8,8 % → 4,3 %,
Log-Verlust −5,7 %, Anfangsstabilität für „Gut“ sinkt wie erwartet. Im
Browser rund eine Sekunde für ~1100 Wiederholungen.

## Offen

- Ab **300 Wiederholungen an späteren Tagen**. Die Seite zeigt, wie viele es sind.
- Nach dem Übernehmen werden bestehende Lernstände nicht neu gerechnet
  (S und D bleiben, bis die Karte wieder drankommt). Neu rechnen aus der
  Historie wäre der nächste Schritt.
- In einigen Monaten erneut anpassen; Antworten mit eigenen Parametern
  tragen `reviews.planer = "eigen"`.
