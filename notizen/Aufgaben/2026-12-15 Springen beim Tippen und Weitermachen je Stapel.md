# Springen beim Tippen und Weitermachen je Stapel (15.12.2026)

## 1. Abrufen: Seite springt beim Tippen (zwei Bildschirmvideos)

**Fehler:** Rechenweg-Karte, Tastatur offen. Beim Tippen sprang die Seite auf
und ab, das Feld „Diesen Schritt schreiben“ verschwand hinter „Nächster
Schritt“.

**Ursache:** Die Knopfzone stand fest über der Tastatur. Bei jedem Rollen des
sichtbaren Ausschnitts (`visualViewport`-`scroll`) wurde sie neu gesetzt und
die Seite nachgerollt. Dieses Nachrollen löste das nächste Rollen aus, und
Safari rollte gleichzeitig selbst zur Schreibmarke. Die beiden schaukelten
sich auf. Weil der Platzhalter bei offener Tastatur 0 hoch war, konnte die
Seite oft gar nicht weit genug rollen.

**Behoben:** Bei offener Tastatur steht die Zone im Fluss, direkt unter dem
Feld (als Kasten). Safari rollt allein zum Feld. Einmal je Karte, Schritt und
Öffnen der Tastatur holt `zoneNachholen` (`src/core/zonenlage.js`, später wieder entfernt, siehe 1b) die Zone
dazu, aber nie so weit, dass das Feld unter den Kopf rutscht. Regel 188.

Nicht am iPhone geprüft, denn eine echte Bildschirmtastatur gibt es im
Prüfbrowser nicht.

## 1b. Noch nicht flüssig (zwei weitere Videos, am selben Tag)

Die großen Sprünge waren weg, aber das Logo zog sich beim Öffnen der Tastatur
und beim Tippen nach oben und unten. Es gab drei Ursachen:

1. Der Kopf wurde der Bewegung von Safari hinterhergeschoben
   (`--vv-oben`), immer einen Takt zu spät.
2. Die Zone wechselte von fest zu im Fluss, während die Tastatur hochfuhr,
   weil die Entscheidung an der Größe des sichtbaren Ausschnitts hing. Die
   Seite wurde dadurch kürzer, und Safari rollte neu.
3. Die App rollte nach 300 ms noch einmal selbst.

**Behoben:** Die Entscheidung fällt jetzt am Fokus. Beim Öffnen der Tastatur
ändert sich nichts mehr, Safari rollt allein. Kopf und Zone gehen mit dem
Inhalt. `core/zonenlage.js` ist wieder entfernt.

Dabei gefunden: Ein Tipp auf einen Knopf der Zone holte den Fokus dorthin,
und die Zone sprang unter dem Finger weg. Ein Fokus in der Zone ändert jetzt
nichts mehr. Regel 188 ist neu gefasst.

## 2. Weitermachen je Stapel (Idee aus dem Bildschirmfoto)

Wunsch: Bei jedem zuletzt gelernten Stapel dort weitermachen, wo man
aufgehört hat, egal ob in den Karteikarten oder im Abrufen, und die Karte
bzw. den Abschnitt gleich sehen.

**Umgesetzt:** „Zuletzt gelernt“ und „Weitermachen“ sind jetzt ein Abschnitt.

- Oben stehen die Stapel als Reiter, seitlich zu schieben.
- Darunter die Stelle des gewählten Stapels:
  - **Karteikarten (Stand von heute):** die Karte, an der man war, zum
    Blättern, dazu „Karteikarten · Karte x von y“.
  - **Abrufen:** die zuletzt gefragte Karte, nur die Frage. Die Lösung zu
    zeigen hieße, vor dem Abruf nachzusehen (Leitsatz). Ein Tipp führt mit
    „Abrufen fortsetzen · x von y“ zurück in die Runde.
  - **Sonst:** der Stapel ab der zuletzt gesehenen Karte.
- Jeweils mit dem Abschnitt der Karte.

Regel 189, Prüfungen in `test/weitermachen.test.js`.

## Offen

- Den Stapel in der Stapelansicht an die Stelle der Karte rollen (heute
  öffnet „Stapel öffnen“ oben).
- Karteikarten ab einer gewählten Karte der Vorschau beginnen.
