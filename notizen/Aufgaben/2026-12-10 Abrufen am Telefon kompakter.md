# Abrufen am Telefon kompakter (10.12.2026)

Meldung: weit scrollen, mehr Scrollweg als Inhalt, „···“ kaputt, Fortschrittsleiste scrollt weg; bei offener Tastatur stand die Knopfzone über dem Antwortfeld.

## Ursachen
- Die Tastatur wurde in der iPhone-App nicht erkannt: `innerHeight` schrumpft dort mit dem sichtbaren Ausschnitt.
- Unten hielt `.mitte` Platz für die Navigierleiste frei, die es im Modus gar nicht gibt. Dazu kam der Platzhalter der Zone.
- Das Menü war rechtsbündig am „···“ ausgerichtet und ragte darum links aus dem Bild.
- Der Balken lag außerhalb des klebenden Kopfs.

## Umgesetzt
- `tastaturOffen()` nimmt als Maßstab die größte je gesehene Höhe; die Zone verschwindet beim Tippen.
- „Zeichen“ und „im Kopf geht auch“ stehen jetzt unter dem Feld, die Zone zeigt nur noch „Aufdecken“.
- „Selbst sprechen“ ist nur noch ein Mikrofonsymbol.
- Der Balken klebt mit dem Kopf, das Menü rückt vom Rand weg.
- Neu unter Einstellungen → Lernen → Bewertungsknöpfe: „2 × 2“. Übereinander bleibt die Vorgabe.

Regel 182 in CLAUDE.md.
