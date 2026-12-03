# Reaktionsgleichungen nach Stufe und Prompt für mehr Aufgaben

Stand: 3.12.2026

## Wunsch

Prompt für den Aufgabenpool in der App bereithalten, nur Abiturniveau,
nichts auf Studienniveau. Dazu die Schwierigkeit wählen: leicht, mittel, schwer.

## Umsetzung

- Jede Aufgabe trägt `stufe` (1 leicht, 2 mittel, 3 schwer). Der Vorrat
  wuchs von 11 auf 29 Aufgaben: 11 leicht, 11 mittel, 7 schwer.
  - Neu leicht: Magnesium verbrennt, Zink in Salzsäure, Kalkbrennen,
    Fällung von Silberchlorid, Sulfatnachweis mit Barium, Veresterung.
  - Neu mittel: Thermit, Zellatmung (Glucose), Bleiakku, Chloralkali-
    Elektrolyse, Phosphorsäure mit Natronlauge.
  - Neu schwer: Oktan, Ostwaldverfahren, Kupfer in Salpetersäure, Kupfer in
    konzentrierter Schwefelsäure, Permanganat mit Eisen(II) und mit
    Oxalsäure, Dichromat mit Eisen(II). Redox in saurer Lösung mit H3O+, wie
    im Unterricht in Baden-Württemberg üblich.
- Wahl in der Kachel (Gemischt, Leicht, Mittel, Schwer) und unter
  Einstellungen → Lernen. Gilt je Gerät. Gemischt ist die Vorgabe, also
  ändert sich ohne Wahl nichts.
- Prompt: `src/core/reaktionenPrompt.js` baut ihn aus der gewählten Stufe
  und den eingetragenen Themen; die Liste vorhandener Kennungen kommt aus
  dem Vorrat und veraltet nicht. Neu darin: ausdrückliche Verbotsliste
  (Komplexe, Iodometrie, alkalische Redox, mehr als sechs Teilchen, Zahlen
  über 25, Organik außer Verbrennung, Veresterung, Verseifung, Gärung).
- `aufgabePruefen` prüft jetzt auch die Stufe.
- Notiz mit dem Prompt: `notizen/Skripte/Prompt Aufgabenpool Reaktionsgleichungen.md`.

## Geprüft

729 Prüfungen, Lint, `no-undef`, Oberflächentest; Stufenwahl und Prompt im
Browser am Handymaß angesehen.
