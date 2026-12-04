---
typ: aufgabe
projekt: Anchor
datum: 2026-12-04
tags: [anchor, chemie, reaktionsgleichungen]
---

# Reaktionspool eingelesen

**Auftrag:** Den Vorrat der täglichen Reaktionsgleichung durch die 150 Aufgaben
aus `07 Anhänge/reaktionsgleichungen-pool.json` ersetzen, Format der bisherigen
elf beibehalten, Dubletten zu den elf entfernen.

## Ergebnis

- Neuer Vorrat: **151 Aufgaben** (leicht 47, mittel 64, schwer 40).
- Die elf ursprünglichen bleiben. Zehn Pool-Aufgaben waren dieselbe Reaktion
  wie eine der elf (rg-001 Knallgas, rg-003 Methan, rg-008 Haber, rg-013
  Propan, rg-048 Rost, rg-052 Silber, rg-054 Hochofen, rg-088 Aluminium,
  rg-094 Ethanol, rg-095 Natrium) und fielen heraus. Ihr Hinweis und ihre
  Erklärung gingen dafür an die jeweilige der elf.
- Keine Dubletten im Pool selbst, keine mangelhafte Aufgabe.
- Von den Ergänzungen vom 3.12. fehlen jetzt zwei: Zink in Salzsäure und
  Permanganat mit Oxalsäure (der Pool hat Oxalat-Ionen statt der Säure).

## Was der Pool anders machte und wie es gelöst ist

| Pool | In der App |
|---|---|
| `aufgabe` (Satz) | wird zum `titel` |
| Formeln als `{ k, formel }` | Texte, `k` wird zur Lösung |
| keine Namen | aus `werkzeug/stoffnamen.json` (156 Stoffe) |
| `hinweis` | erster Hinweis, vor den gerechneten |
| `erklaerung` | nach dem Lösen, über dem Lösungsweg |
| Teilgleichungen mit `e^-` | Elektronen zählen jetzt: keine Atome, Ladung −1 |

Ein künftiger Pool in derselben Form geht mit einem Befehl:

    node werkzeug/reaktionen-einlesen.mjs <pool.json> --schreiben

Kommt ein Stoff vor, der nicht in der Namensliste steht, meldet das Werkzeug
die Aufgabe als mangelhaft; dann den Namen in `stoffnamen.json` nachtragen.
