# Design Phase 1: Werte vereinheitlicht (15.12.2026)

Plan und Bestand: `notizen/Analysen/2026-12-15 Design aufräumen – Bestand und Plan.md`.
Regeln: `DESIGN.md`, CLAUDE.md Regel 191, Prüfung `test/stufen.test.js`.

## Zahlen (stil.css)

| | vorher | nachher |
|---|---|---|
| Schriftgrößen | 30 Schreibweisen, 27 feste Einzelwerte | 7 Stufen + `--s-zahl`; fest nur Felder (min. 16 px), 28-px-Deckel am Telefon, em-Werte bei Formeln |
| Rundungen | 35 Schreibweisen, 12 feste px-Werte, 12 Faktoren | 4 Stufen; fest nur Pillen, Logo, Masken, 1–2-px-Feinheiten |
| Abstände | 149 Schreibweisen, 35 feste Einzelwerte | 6 Stufen × Dichte; fest nur Leistenplatz, Feinheiten, Symbol-Einrückung |
| Schatten | 16 (9 echte) | 2 (+ Ringe für Fokus und Auswahl) |
| Bewegung | 49 Schreibweisen, 12 feste Dauern | 3 Dauern; fest nur Tonwelle und die Abschaltung bei reduzierter Bewegung |

JSX: 57 feste Schriftgrößen, 16 Rundungen, 468 Abstände → keine, außer 0,
`auto` und zwei kommentierten Einrückungen (Lupe, Fächerbaum).

## Was sich sichtbar geändert hat

- Größe, Dichte und Rundung aus „Aussehen“ wirken jetzt überall. Anchor grün
  (14 px, eng) ist etwas straffer, Überschriften etwa 7 % kleiner; „Groß“ und
  „Papier“ (luftig) sind größer und luftiger.
- Nichts mehr unter 12 px (Achsen, Fußleiste, Zähler, Tastenhinweise).
- Karteikarte schwebt weniger (Kachel-Schatten), Meteor ohne Leuchten.
- Fokusring in der Akzentfarbe statt im alten Blau; Masken blenden weich
  (die alte Dauer war ungültig).
- „Ruhig“ hält jetzt auch Pulsen, Flackern und Wackeln an.
- Modus-Kopf am Telefon einzeilig, der Name kürzt sich (bei „Groß“ rutschte
  das „···“ sonst in eine zweite Zeile).
- Frage im Abrufen am Telefon höchstens 28 px.
- Tippflächen: Stern-Knopf 44 × 44, Lernzeit auf der Startseite 44 hoch.

## Geprüft

Lint, `no-undef`, 820 Prüfungen, Bau, Oberflächentest. Bilder vorher/nachher
(Beispieldaten) in dunkel, hell, Nacht, Groß, Handy und PC; keine Seite zu
breit, kein Feld unter 16 px, keine Tippfläche am Handy flacher als vorher
(Textknöpfe sind bei „Eng“ etwas schmaler, alle über 44 px breit).
Knopfzone im Abrufen bei „Groß“ vollständig im Bild.

## Nicht geprüft

- Am echten iPhone und iPad (Safari, Tastatur, Sicherheitsränder).
- Jede Unterseite einzeln: fotografiert wurden 8 Seiten; Dialoge, Editor,
  Punkte, Prüfungen und Übungsmodi nur über den Oberflächentest.
- Eigene Erscheinungsbilder mit Rundung 0 oder Schriftgröße 22.
