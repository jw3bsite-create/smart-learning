# Tiefe – Schritt 4: Punkte und Menü „Mehr“

Teil des Auftrags „Anchor neu gestalten“.

## Gebaut

- **Punkte**: oben eine große Zahl (hochgerechnete Abiturpunkte, sonst die erreichten), darunter der Balken mit Zielmarke und ein Satz, was dafür nötig ist. Dann die vier Halbjahre als eine Reihe: je Halbjahr Schnitt und Ziel, ein Tipp wählt es. Der Schnitt über alles steht als Satz darunter. Die Fächer sind Zeilen mit rechtsbündigen Punkten.
- **Probe-Modus**: färbt den ganzen Seitenkopf, der Titel heißt dann „Probe“.
- **Menü „Mehr“**: Suche oben, dann die Gruppen Üben, Auswerten und Verwalten.

## Was wohin gezogen ist

| Was | Vorher | Jetzt |
|---|---|---|
| Probe-Modus an/aus | Würfel im Kopf der Punkte | „···“ oben rechts auf Punkte (dazu „Beenden“ im Hinweis) |
| Fächer übernehmen | Knopf im Kopf | „···“ oben rechts auf Punkte |
| Fach anlegen | gefüllter Knopf „+ Fach“ | „+“ oben rechts |
| Schnitt über alles, Umgerechnet | zwei Kacheln | ein Satz unter den Halbjahren |
| Halbjahresziele (vier Zellen) | im Abi-Kasten | die Halbjahresreihe, die zugleich wählt |
| Balken je Fach (0–15) | in jeder Fachzeile | entfallen, die Zahl steht rechts |
| Fortschritt, Papierkorb, Einstellungen | unten in der Leiste | Gruppen Auswerten bzw. Verwalten |
| „Alle Stapel“ | eigene Zeile unter „Stapel verwalten“ | „Stapel“ in Verwalten, Ordner darunter eingerückt |

## Die drei schwächsten Stellen nach den Fotos – behoben

1. **Ziffern gesperrt** („12 , 3“): `tabular-nums` nur in Spalten, nicht bei einzelnen Zahlen.
2. **Genauer Schnitt ungerundet** („11.58333…“): wird jetzt wie alle Punkte gesetzt („genau 11,6“).
3. **Kopf in „Papier“ brach um, „?“ stand allein**: Probe ins „···“, das „?“ steht neben „hochgerechnet“.

Dazu: Halbjahre heißen in der Reihe kurz „12.1“ … „13.2“, sonst brachen sie dreizeilig um. Keine Ketten mit Mittelpunkten mehr in der Zeile über dem Halbjahr.

## Offen

- Schritt 5: PC (720 px Lesebreite, Liste und Detail), Karteikarten-Einstellungen ins Menü, Prüfung mit „Minimal“, 360 px und „Groß“, Schriften im Flugmodus, DESIGN.md.
