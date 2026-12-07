# Absätze im Kartentext

*7.12.2026, Nutzer: Absätze auf der Lösungsseite fehlten beim Abrufen.*

Im Editor blieben Zeilenumbrüche sichtbar (`white-space: pre-wrap` an der
Kartenzeile), angezeigt wird Kartentext aber über `ui/Formel.jsx` — und dort
faltete der Browser jeden Umbruch zu einem Leerzeichen.

Lösung: Enthält ein Text einen Umbruch, legt `Formel` ihn in eine Hülle
`.absaetze` mit `white-space: pre-line`. Weil jeder Kartentext durch `Formel`
läuft, gilt das in Abrufen, Lernsnack, Karteikarten und den Übungsmodi.
Text ohne Umbruch bleibt unverändert. Regel 166 in CLAUDE.md.
