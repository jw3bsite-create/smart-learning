# Fehler aus der UX-Durchsicht behoben (8. Dezember 2026)

Grundlage: `notizen/Analysen/2026-12-08 Abläufe und Bequemlichkeit.md`,
Abschnitt A, Punkte 1–6 (Wunsch des Nutzers: „1-6 jetzt“).

| Nr. | Fehler | Behoben durch |
|---|---|---|
| 1 | „Fragen“ mit doppelter Logo-Leiste und Navigierleiste | `App.jsx`: Fragen kehrt vor dem Seitenrahmen zurück wie die anderen Modi |
| 2 | Hinweis nach dem ersten „Nochmal“ lief aus dem Bild | `.rueckgaengig-hinweis { white-space: normal }` |
| 3 | Rundenleiste und +-Knopf über dem Lernsnack | Startseite zeigt die Runde im Fluss unter dem Lernsnack; sonst teilen Leiste und +-Knopf eine Zeile, „Fortsetzen“ wird dort zum Pfeil |
| 4 | Akzent in „Anchor grün“ als Schrift unlesbar (1,6 : 1) | `--akzent-text` (4,5 : 1) und `--akzent-rand` (3 : 1), gerechnet in `lesbareFarbe`; alle Text-, Symbol-, Rand- und Balkenfarben umgestellt |
| 5 | Modus-Titel fest in Serifenschrift | alle festen `var(--serifen)` → `var(--schrift-karten)` |
| 6 | Erster Start: Text und Knopf widersprachen sich | „Am Anfang steht ein Fach …“, Knopf „Erstes Fach anlegen“ |

## Farben je Erscheinungsbild (Schrift / Rand)

| Bild | Akzent | Schrift | Rand |
|---|---|---|---|
| Anchor grün | #064237 | #0ea085 | #0c836e |
| Grün | #0a9e54 | #0ba859 | #0a9e54 |
| Papier | #a9743f | #8b6034 | #a9743f |
| Papier dunkel | #a9743f | #bc834b | #a9743f |
| Blau, Nacht, Groß | unverändert | | |

## Geprüft

- `npm test` (780), Lint, `no-undef`, Bau, Oberflächentest.
- Gezielter Durchlauf am Handymaß (390 × 844): neun Prüfpunkte, alle grün —
  eine Logo-Leiste und keine Navigierleiste in „Fragen“, Hinweis im Bild,
  Runde im Fluss, keine Lernsnack-Felder verdeckt, „Start“ 5,5 : 1,
  „Fortsetzen“ 4,7 : 1, Leiste und +-Knopf auf derselben Höhe.
- Nicht am echten iPhone.

## Offen aus der Durchsicht

Abschnitte B–D und die Vorschläge 5–13 der Analyse (Erklärabsätze, Kopf der
Frage, Karteikarten-Optionen, Editor, Zahlen auf den Kacheln, Fachseite,
„Für heute fertig“) sowie Punkt 7 („Weiterschreiben“ zu groß).
