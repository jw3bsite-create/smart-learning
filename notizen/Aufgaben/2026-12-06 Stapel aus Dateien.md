---
typ: aufgabe
projekt: Anchor
datum: 2026-12-06
tags: [anchor, erstellen, dateien, entwuerfe]
---

# Stapel aus Dateien

**Wunsch:** „dass man auch noch aus Dateien Lernmaterial erstellen kann“.

## Was gebaut ist

Erreichbar über **+ → Neuer Stapel → Aus Datei**. Auch „Aus Text“ und der
KI-Generator haben jetzt „Aus einer Datei“.

| Format | Was gelesen wird |
|---|---|
| PDF | Text mit Lage; große Schrift wird Überschrift, zwei Spalten werden eine Tabellenzeile |
| Word (.docx) | Überschriften (Formatvorlage), Absätze, Listen, Tabellen |
| PowerPoint (.pptx) | je Folie Titel + Text, Tabellen; Foliennummer/Fußzeile nicht |
| Excel (.xlsx) | Zeilen, Zellen mit Tabulator |
| LibreOffice (.odt, .odp) | wie Word und PowerPoint |
| Text, Markdown, CSV | Markdown-Überschriften, Listen, Tabellen |
| Webseite, Webarchiv | Überschriften, Absätze, Tabellen |
| Stapeldatei (.json) | geht weiter an „Stapeldatei einlesen“ |

Nicht lesbar, mit Hinweis: alte `.doc`/`.ppt` (als .docx/PDF speichern),
Pages/Keynote (als Word/PDF exportieren), eingescannte PDFs (über „Aus Bild“).

## Drei Wege — der Mensch wählt

1. **Als Liste:** je Zeile eine Karte (Vokabeltabellen, Begriff – Erklärung).
   Durchsicht wie bei „Aus Text“, Seiten tauschbar.
2. **Überschriften als Fragen:** jede Überschrift ein Entwurf, der Text darunter
   als Auszug daneben. Rückseite selbst schreiben.
3. **Mit Sprachmodell:** Text (kürzbar) geht in den KI-Generator; heraus kommen
   nur Vorderseiten, Vorschläge erst nach der eigenen Rückseite (M8).

Vorgeschlagen wird: Liste, wenn die meisten Zeilen Paare sind; sonst
Überschriften; sonst Sprachmodell.

## Warum keine fertigen Karten aus einem Skript

Leitsatz: Was das Abrufen erleichtert statt erzwingt, ist ein Fehler. Beim
Erstellen gilt dasselbe für das Formulieren: Wer die Rückseite selbst
schreibt, hat schon einmal abgerufen. Darum nur Vorderseiten oder Listen,
die ohnehin schon Paare sind.

## Technik

- Keine neue Abhängigkeit: ZIP entpackt der Browser (`DecompressionStream`),
  das XML lesen Suchmuster. Bilder, Formeleditor-Formeln und Textfelder
  bleiben draußen.
- `core/dateitext.js`, `ui/DateiEinfuhr.jsx`, Prüfungen in
  `test/dateitext.test.js` (baut Word-, PowerPoint-, Excel- und
  OpenDocument-Dateien selbst). Regel 160 in CLAUDE.md.

## Mögliche nächste Schritte

- Bilder aus Word/PowerPoint als Bild der Vorderseite übernehmen.
- Aus Folien: Titel als Vorderseite, Stichpunkte als Kernpunkte (`•`) einer
  Rückseite — wäre aber wieder eine fertige Karte; erst nach Rückfrage.
