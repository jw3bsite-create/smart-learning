# Skill „anchor-stapel“ — Stapeldateien im richtigen Format

*9. Dezember 2026 · Wunsch: „Schreibe mir einen Skill, der für Anchor immer
die richtigen Dateiformate erstellt, wenn es einen Stapel erstellen soll.“*

## Was es gibt

| Datei | Wofür |
|---|---|
| `.claude/skills/anchor-stapel/SKILL.md` | Format, Kartenarten, Ablauf, Übergabe |
| `.claude/skills/anchor-stapel/references/beispiele.md` | Beispiele je Fach |
| `.claude/skills/anchor-stapel/scripts/pruefen.py` | Prüfer ohne Repository (claude.ai) |
| `werkzeug/stapeldatei-pruefen.mjs` | Prüfer im Repository, mit KaTeX |
| `src/core/stapelpruefung.js` | die Regeln des Prüfers |
| `test/stapelpruefung.test.js` | 11 Prüfungen, auch: Python = Kern, jedes Beispiel gültig |

Im Repository findet Claude Code den Skill von selbst. Für claude.ai gibt es
das Paket `anchor-stapel.skill` (unter Einstellungen → Fähigkeiten hochladen).

## Wann er greift

Sobald aus Arbeitsblatt, PDF, Foto, Mitschrift, Vokabelliste oder einem
Thema Karten für Anchor werden sollen — auch bei „mach mir Karten dazu“ ohne
Formatangabe.

## Was er festlegt

- JSON `anchor-stapel`, Fassung 1; CSV nur auf Wunsch.
- Kartenart nach Inhalt: frei · `cloze` (Merksatz) · `mehrschritt`
  (Rechenweg) · `aufgabe` (Operator, Minuten, Erwartungshorizont `• (n)`).
  Keine Bildkarten.
- Kernpunkte `•` für mehrteilige Antworten, Hinweise sparsam,
  Pflichtbegriffe nur, wo Fachbegriffe genannt werden müssen.
- Der Nutzer wählt die Aufgaben; fehlt ein Aufgabentyp, wird nachgefragt.
- Prüfen, bis ✓; ablegen in `Stapeldateien/` (nicht im Git).

## Was der Prüfer findet, die App aber annimmt

1. **Verschluckte Backslashes**: `"\frac"` ist gültiges JSON — `\f` ist ein
   Seitenvorschub, in der App steht „rac{1}{2}“. Ebenso `\t` (\times,
   \theta), `\b` (\beta), `\r` (\rho, \right), `\n` (\nu, \neq) in Formeln.
   `\cdot`, `\vec` machen das JSON ungültig; der Prüfer nennt die Zeile.
2. Formeln, die KaTeX nicht setzen kann.
3. Ein einzelnes `$`.
4. **Eine Lücke mitten in einer Formel** (`$E = {{mc^2}}$`) zerreißt sie.
   Richtig: `{{$E = mc^2$}}`.
5. Aufgabe ohne `•`, ohne Punkte, ohne Operator; Rechenweg mit einem Schritt;
   doppelte Vorderseiten.

## Nebenbei behoben

Im Abrufen setzte der Lückentext nur die gesuchte Lücke als Formel; der Text
drumherum und die übrigen Lücken standen mit rohen `$…$` da. Jetzt läuft
alles durch `Formel` (Regel 34).

## Offen

- Getestet an den eigenen Beispielen und an absichtlich kaputten Dateien,
  noch nicht an einem echten Arbeitsblatt. Beim ersten echten Stapel ansehen,
  ob Kartenzuschnitt und Rechenwegschritte passen.
- Ein Vergleich mit und ohne Skill (Testläufe mit Teilagenten) ist möglich,
  wenn gewünscht.
