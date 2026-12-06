# Tonwelle beim Sprechen

*6.12.2026, Wunsch des Nutzers: „Selbst sprechen“ am Handy war holprig. Das
Mikrofon soll bleiben, der Text beim Sprechen einer kleinen Tonwelle
weichen, wie bei Spracheingaben in anderen Apps.*

## Vorher

Beim Start ersetzte „Aufnahme beenden“ den Knopf, dazu kamen ein roter Punkt,
die Zeit und „spricht … höchstens 1:30“. In der schmalen Werkzeugzeile neben
„Bild“ brach das am Telefon um, und alles darunter sprang.

Dazu ein echter Fehler: Die Uhr rief `beenden()` aus dem
Zustandsaktualisierer heraus auf. React ruft den im Prüflauf doppelt auf.

## Jetzt

- Derselbe Knopf an derselben Stelle und in derselben Breite (gemessen beim
  Start), das Mikrofon rot und pulsierend, daneben 12 Balken Welle und die
  Zeit. Ein Tipp beendet.
- `ui/Tonwelle.jsx`: AnalyserNode an der Mikrofonspur, alle 70 ms ein neuer
  Balken (der lauteste Moment seitdem), läuft von rechts nach links.
- `pegel(bytes)` in `core/ton.js`: Effektivwert mit Rauschsockel und Wurzel,
  damit leises Sprechen sichtbar ausschlägt. Geprüft in `test/ton.test.js`.
- iPhone: Den AudioContext legt der Tipp selbst an, sonst bleibt er stumm.

## Geprüft

- Im Browser am Handymaß mit nachgebildetem Mikrofon: Die Welle schlägt aus, der Knopf behält 151 Punkte Breite und seine Stelle, die Aufnahme wird gespeichert.
- Am echten iPhone noch nicht geprüft.
