# Nach dem Löschen einer Karte an der Stelle bleiben (3.12.2026)

Wunsch: Nach dem Löschen einer Karte in einem Stapel nicht nach oben springen,
sondern dort bleiben, wo man war.

## Ursache

Jeder Dialog — auch die Rückfrage „Karte löschen?“ — sperrt das Scrollen der
Seite dahinter (`overflow: hidden` am Wurzelelement). Safari auf dem iPhone
setzt dabei die Scrollstellung zurück; nach dem Schließen stand man oben.
Im Chromium am PC tritt das nicht auf.

## Lösung (`src/ui/basis.jsx`)

Der erste offene Dialog merkt sich die Stelle; nach dem letzten geht es
dorthin zurück (sofort und nach dem nächsten Zeichnen noch einmal, wenn die
Liste ohne die gelöschte Karte steht). Führt ein Dialog auf eine andere Seite,
beginnt die wie bisher oben.

Gilt für alle Dialoge, nicht nur fürs Löschen: Abbrechen, Bearbeiten,
Rückfragen — überall bleibt die Stelle.

## Geprüft

Stapelansicht und Editor, mit nachgestelltem Safari-Sprung im offenen Dialog:
Stelle nach dem Löschen wie vorher. Gegenprobe: Stift → Editor springt
weiterhin zur Karte. Auf dem iPhone selbst noch nicht geprüft.
