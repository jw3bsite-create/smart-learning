# Skript: werkzeug/auswertung.mjs

Wertet eine Anchor-Sicherungsdatei aus, ohne die App — dieselbe Rechnung wie
die Seite *Auswertung*.

```bash
node werkzeug/auswertung.mjs anchor-2026-12-15.json --planer
```

Ausgabe: Markdown mit der Tabelle „Wirken die Maßnahmen?“ und (mit
`--planer`) dem Vergleich Vorgabe gegen angepasste Parameter samt den
Parameterwerten.

Ablauf im Chat: Sicherungsdatei (Einstellungen → Daten → Sicherung) in den
Chat geben → Skript laufen lassen → Ergebnis in
[[Wirken die Recherche-Maßnahmen]] eintragen. Die Datei selbst nicht ins Git.
