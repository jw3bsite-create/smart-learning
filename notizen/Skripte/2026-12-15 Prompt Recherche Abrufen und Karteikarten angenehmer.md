# Prompt: Recherche – Abrufen und Karteikarten angenehmer machen (15.12.2026)

*Auf Wunsch des Nutzers: „es macht irgendwie nicht so Spaß, es ist ein
bisschen mühsamer, als es sein könnte“. Unten steht ein Text, der als Ganzes
in einen Chat (mit Recherche) eingefügt werden kann. Er beschreibt den Stand
von `main` am 15.12.2026, gebaut aus CLAUDE.md und den Notizen
`Analysen/2026-12-08 Abläufe und Bequemlichkeit.md` und
`Ideen/Kleine Verbesserungen (Dezember 2026).md`. Keine persönlichen Daten.*

Bezug zu früheren Notizen: Die Durchsicht vom 8.12. hat schon Reibung
gefunden (zu viel Text, schwebende Leisten, Optionen vor dem Inhalt, kein
„für heute fertig“). Davon ist vieles behoben, offen sind u. a. Punkt 6–9,
12 und 13 dort. Der Prompt fragt darum weniger nach Fehlern als nach
**Motivation, Fluss und Gefühl**.

---

## Text zum Einfügen

```
Ich baue eine Lern-App für mein Abitur (Technisches Gymnasium, Abi 2028). Sie
läuft im Browser und als App auf iPhone und PC. Ich nutze sie täglich, aber
sie macht mir zu wenig Spaß: Sie fühlt sich mühsamer an, als sie sein müsste,
und ich bleibe nicht so lange dran, wie ich möchte. Bitte recherchiere, wie
ich das ändern kann, und mach konkrete Vorschläge.

== Die Grundidee (nicht verhandelbar) ==
Die App ist kein Wissensspeicher, sondern zwingt zum Abrufen aus dem
Gedächtnis und verteilt dieses Abrufen über Monate (Spaced Repetition mit
FSRS). Leitsatz: Alles, was das Abrufen erleichtert statt es zu erzwingen,
ist ein Fehler – auch wenn es sich besser anfühlt.
Daraus folgen feste Grenzen:
- Im Abrufen kein Multiple Choice, kein Wischen, kein Aufdecken ohne Versuch.
- Die Bewertung wählt immer der Mensch, nie ein Textvergleich.
- Keine Selbstauswahl einzelner Wiederholungskarten (Fach und Umfang ja).
- Keine Strähne für bloßes Öffnen, kein Wiederlese- oder Zusammenfassungs-
  modus, keine KI-Noten.
Vorschläge sollen also Spaß, Fluss und Durchhalten verbessern, OHNE das
Abrufen leichter zu machen. Wenn ein Vorschlag diese Grenze berührt, sag es
ausdrücklich dazu.

== Zwei Wege ==
1. ABRUFEN (der eigentliche Lernweg): zählt für den Plan (FSRS), die
   Kalibrierung und die Behaltenskurve.
2. ÜBUNGSMODI (Karteikarten, Lernen, Schreiben, Test, Zuordnen u. a.):
   werden als "Übung" verbucht und verschieben keine Termine. Hier ist mehr
   erlaubt (Wischen, Auswahlfragen).
Beide zählen für die Strähne.

== So läuft Abrufen heute ==
Start: Ich wähle ein Fach (oder alle Fächer) und die Rundengröße
(Klein/Mittel/Groß/Frei; ein Tipp wählt, Doppeltipp oder Enter startet).
In die Runde kommen alle fälligen Karten plus neue bis zum Tageslimit, unter
den Fälligen gewichtet nach Klausurnähe.

Je Karte:
1. Die Frage steht da, darüber ein Kopf mit Fach · Stapel · Richtung.
2. Ich tippe meine Antwort (oder antworte im Kopf – ein leeres Feld ist
   erlaubt). Bei Bildern mit Masken tippe ich direkt in Felder über den
   Masken. Nach 10 Sekunden erscheint "Hinweis zeigen" (wer ihn nutzt,
   darf danach nicht "Leicht" wählen).
3. "Antwort fertig" → Selbsteinschätzung: Sicher / Unsicher / Keine Ahnung.
   Diese Wahl deckt zugleich die Lösung auf. ("Weiterschreiben" führt zurück
   ins Tippen, solange nichts aufgedeckt ist.)
4. Lösung erscheint. Hat die Rückseite Kernpunkte (Zeilen mit •), hake ich
   ab, welche ich hatte; daraus wird eine Note vorgeschlagen.
5. Bewertung in vier Stufen: Nochmal / Schwer / Gut / Leicht. Exakte
   Übereinstimmung wird nur gemeldet, entscheiden muss ich.
6. 10 Sekunden lang "Rückgängig" (Taste Z).
Die Knöpfe stehen am Handy in einer festen Zone unten, auf festen Plätzen
("Aufdecken" liegt dort, wo danach "Gut" erscheint); am PC unter der Karte.

Innerhalb der Runde:
- Falsche Karten kommen nach einigen Karten oder spätestens nach ~40–60 s
  wieder (Wiedervorlage, ohne erneute Einschätzung). Langsam richtige
  einmal später nochmal. Nach vier "Nochmal" gilt eine Karte als
  Problemkarte; dann bietet die App an, sie zu zerlegen oder zu schärfen.
- Ein Balken oben misst, was sitzt (richtig = 1, Fehlversuch = 1/2).
- Über "···" kann ich jede Bewertung dieser Runde nachträglich ändern,
  dazu Tastenkürzel und Einstellungen.
- Die Runde übersteht Seitenwechsel und Neuladen; über der unteren Leiste
  steht "Abrufen · 7 von 20 · Fortsetzen".
Ende der Runde: Zusammenfassung, Enter = noch eine Runde, 1–4 = Größe.
Ist alles Fällige durch, fragt die App, ob es weitergeht (neue Karten über
das Limit oder vorgezogene als Übung).
Am Tag danach: Was ich mit "Sicher" eingeschätzt und dann falsch hatte,
steht auf der Startseite als Nachprüfung.

Lernsnack: Auf der Startseite (und in jedem Stapel) steht eine Kachel mit
einer echten Abruf-Frage – derselbe Ablauf in klein (5/10/20/ohne Ende
Karten). Ein Tipp auf die Kachel nimmt den Stand ins große Abrufen mit.

== So laufen die Karteikarten heute (Übungsmodus) ==
- Eine Karte, Tipp dreht sie um. Wischen rechts = "Weiß ich", links =
  "Noch üben", nach oben = "gewusst, aber mit Mühe" (Tasten ↑ ↓ M).
- Was ich nicht wusste, kommt in derselben Runde nach einigen Karten oder
  nach der Uhr wieder.
- Oben ein Balken, unten eine Zeile mit gewusst / nicht gewusst je Karte.
- Rückgängig 10 Sekunden (Taste Z).
- Selbstlauf (optional): Die Karte dreht sich nach einer Denkzeit von
  selbst um und läuft nach einer Lesezeit weiter; die Zeiten richten sich
  nach der Textlänge, Tempo Ruhig/Normal/Zügig.
- Über der Karte stehen Einstellungen (Abfragerichtung, "Nur Markierte").
- Ende: "Noch eine Runde", "Nur die nicht gewussten", "Die mit Mühe noch
  einmal", "Beide zusammen". Nach einer guten Runde bietet eine "Brücke"
  an, die gewussten, bald fälligen Karten gleich echt abzurufen.
- Die Stelle wird je Stapel gemerkt (bis 4 Uhr früh); auf der Startseite
  steht "Weitermachen · Karte x von y" mit einer Vorschau der Karten.

== Was sonst da ist ==
Strähne mit Pensum und Ruhetagen (zählt abgerufene Karten, halbe Flamme
für einen Mindesttag), Wochenbild, Fortschritt je Fach, Kalibrierungskurve
(wie gut meine Einschätzung trifft), Fehlerheft, Punkte/Abi-Ziel,
Push-/Kurzbefehl-Erinnerung, "Für heute"-Zahlen auf der Startseite.

== Was ich selbst schon als mühsam erkannt habe ==
- Pro Karte viele Schritte: tippen → Antwort fertig → Einschätzung →
  (Kernpunkte) → Bewertung. Das ist Absicht, fühlt sich aber zäh an.
- Es gibt kein klares "Für heute fertig" – nach der Runde kommt gleich
  die nächste.
- Viel Text und Kopfzeilen, Optionen stehen vor dem Inhalt.
- Wenig Gefühl von Fortschritt innerhalb einer Sitzung, wenig Belohnung.
- Am Handy: Tastatur, feste Leisten und Knöpfe konkurrieren um Platz.

== Was ich von dir möchte ==
1. Recherche (mit Quellen, möglichst Studien oder gut belegte Praxis aus
   Anki, Duolingo, Quizlet, RemNote, Brainscape, Spielen):
   - Was hält Lernende bei Spaced-Repetition-Apps langfristig dabei, und
     warum hören sie auf (Review-Lawine, Langeweile, fehlendes
     Erfolgserlebnis)?
   - Flow beim Abrufen: Tempo, Rhythmus, Reibung pro Karte, Mikro-
     Interaktionen (Haptik, Ton, Animation, Rückmeldung), Pausen.
   - Gamification, die den Lerneffekt nicht verwässert (und solche, die
     nachweislich schadet – z. B. Punkte fürs Klicken, Strähnenangst).
   - Fortschrittsgefühl: Ziele pro Sitzung, sichtbares Wachsen des Wissens,
     Abschlussmomente, Variation (z. B. Interleaving, Überraschungen).
   - Selbsteinschätzung + Bewertung: Wie lässt sich ein zweistufiges
     Urteil so gestalten, dass es schnell und angenehm ist?
   - Sitzungslänge und Einstieg: Wie senkt man die Hürde anzufangen, wie
     verlängert man Sitzungen, ohne Druck?
2. Daraus eine priorisierte Liste von 10–15 konkreten Änderungen für MEINE
   App, je mit: was genau, warum (Beleg), wie sehr es Spaß/Dranbleiben
   verbessert, Aufwand (klein/mittel/groß), und ob es den Leitsatz berührt.
3. Getrennt: 3 "schnelle Gewinne", die ich diese Woche bauen kann.
4. Getrennt: Was ich bewusst NICHT tun sollte, obwohl es verlockend ist.
Antworte auf Deutsch.
```

---

## Nach der Recherche

Das Ergebnis als neue Notiz unter `notizen/Analysen/` ablegen und
Vorschläge, die den Leitsatz oder Regel 7 berühren, vor dem Bau nachfragen
(Abschnitt „Was ausdrücklich nicht gebaut wird“ in CLAUDE.md).
