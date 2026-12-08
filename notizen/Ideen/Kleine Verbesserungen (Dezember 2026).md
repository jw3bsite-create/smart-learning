# Kleine Verbesserungen (Dezember 2026)

*8.12.2026, auf Frage des Nutzers: Was lässt sich noch verbessern, vor allem
Kleinigkeiten wie Zählung im Stapel, Maskieren, Bilder antippen? Nichts davon
ist gebaut. Jede Zeile wurde am Code geprüft (Stand main, 8.12.2026).*

*Nachtrag 8.12.2026: 1, 2, 4, 7, 8 und 12 sind gebaut (✅), 11 wird nicht
gebaut (❌, Entscheidung des Nutzers), siehe
`Aufgaben/2026-12-08 Kleine Verbesserungen umgesetzt.md`.*

## Bilder und Masken

1. ✅ **Karteikarten zeigen die Lösung unter einer Maske nie.** Masken heben
   sich nur mit `aufgedeckt`; die Karteikarten setzen es nie. Ist die
   Vorderseite ein maskiertes Arbeitsblatt, sieht man auch nach dem Umdrehen
   nicht, was darunter stand. Vorschlag: auf der Rückseite das Fragebild noch
   einmal offen zeigen, wie im Lernsnack (Regel 140).
2. ✅ **Lösungsbild im Abrufen ist höchstens 120 Punkte hoch** und lässt sich
   nicht vergrößern. Vorschlag: `vergroessern` dort einschalten (nach dem
   Aufdecken, die Antwortfelder auf den Masken stören dann nicht mehr).
3. **Im großen Bild nicht zoomen.** Am Telefon ist Zoomen abgeschaltet
   (Regel 63), auch im Vergrößern-Fenster. Vorschlag: dort Doppeltipp und
   zwei Finger zum Heranzoomen, wie im Masken-Werkzeug (1×–4×).
4. ✅ **Antwortfelder auf Masken: Enter springt weiter.** Heute tut Enter im
   Maskenfeld nichts. Vorschlag: Enter springt ins nächste Feld, im letzten
   wie „Antwort fertig“.
5. **Eine Abfrage je Maske** (aus `Bildmasken statt Pinsel.md`): jede Maske
   eigenständig geplant wie Lückentexte. Größerer Umbau, Rückfrage nötig.
6. **Masken in der Stapeldatei**, damit Arbeitsblätter aus dem Chat gleich
   maskiert ankommen.

## Karteikarten

7. ✅ **„Nur die nicht gewussten noch einmal“** am Ende der Runde, neben „Noch
   eine Runde“ (wie Quizlet). Übungsmodus, also keine Selbstauswahl im
   Sinne von Regel 7.
8. ✅ **Den letzten Wisch zurücknehmen.** Der Pfeil zurück blättert nur; das
   Urteil und die Wiedervorlage bleiben stehen. Vorschlag: Rückgängig wie im
   Abrufen (zehn Sekunden, Taste Z).
9. **Am Ende zählen „Fehler“ weiter Versuche** (seit Regel 173 zählt die
   Zeile unten Karten). Einheitlich machen: „2 Karten nicht gewusst
   (3 Fehlversuche)“.

## Abrufen und Lernsnack

10. **Hinweis nach zehn Sekunden auch im Lernsnack** (heute nur im großen
    Abrufen, Regel 172).
11. ❌ **Antworten mit Hinweis**: entscheiden, ob sie in Kalibrierung und
    Planer-Anpassung (`optimierer.js`) mitzählen oder herausfallen.
12. ✅ **Tastenkürzel zeigen** (Taste „?“) in Abrufen und Karteikarten. Heute
    gibt es die Übersicht nur im Editor.

## Schon notiert

- Kurzer Einstieg für neue Nutzer (`Analysen/2026-12-04 Sicherheit und
  Fehlerscan vor dem Teilen.md`, Punkt 5).
- Apple-Stil auf iOS (`Ideen/Apple-Stil auf iOS.md`).
