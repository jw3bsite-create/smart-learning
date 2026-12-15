# Flow-Maßnahmen gebaut (15. Dezember 2026)

Grundlage: `notizen/Analysen/2026-12-15 Flow-Recherche.md`. Regel 190 in CLAUDE.md.

## Was sich ändert

| Nr. | Was | Wo | Schalter |
|---|---|---|---|
| 1 | Beim Tippen stehen Sicher / Unsicher / Keine Ahnung schon da; ein Tipp schließt ab und deckt auf | `modes/Abrufen.jsx` (`einTipp`) | f1 |
| 2 | „Für heute fertig“ mit „Fertig“ vorn (Enter), „Noch eine Runde“ kleiner, „morgen etwa N“ | Rundenende im Abrufen | — |
| 3 | Das Abrufen beginnt sofort mit der gemerkten Größe; Größe im „···“ | `modes/Abrufen.jsx`, `RundenWahl` entfallen | — |
| 4 | Im Lernsnack Beantwortetes zählt im großen Abrufen als geschafft („2 / 5“) | `ui/AbrufEinstieg.jsx`, `core/runde.js` | — |
| 5 | Leicht · schwer · leicht: leichte Karte zuerst, leichteste zuletzt | `sanfterRahmen` in `core/flow.js` | f5 |
| 7 | Rückstau: keine neuen Karten im Fach, vorn die Tagesportion („15 heute von 41 offen“) | `core/warteschlange.js`, `core/store.jsx`, Startseite, Reiter | f7 |
| 8 | „Nochmal“ nach „Sicher“: Lösung steht allein, „Weiter“ nach 1,5 s, erst dann verbucht | `modes/Abrufen.jsx` (`innehalten`) | f8 |
| 9 | Fazit in Tagen: „7 Karten halten jetzt mindestens drei Wochen …“ | `rundenFazit`, `fazitInWorten` | — |

## Geprüft

- 814 Prüfungen (neu: `test/flow.test.js`), Lint, `no-undef`, Bau, Oberflächentest (an den neuen Ablauf angepasst).
- Im Browser am Handymaß: ohne Größenwahl gestartet; ein Tipp deckt auf; Innehalten gesperrt, dann weiter; Menü mit Rundengrößen; Rundenende „Für heute fertig“, Enter führt zur Startseite; Snack → Abrufen zählt „2 / 5“; Startseite mit Portion 15: „15 heute von 41 offen“.
- Nicht am iPhone geprüft.

## Offen

- Ein Tipp auch im Lernsnack (dort feste Höhen, Regel 83).
- Nach zwei Wochen: `#/auswertung` für f1, f5, f7, f8.
