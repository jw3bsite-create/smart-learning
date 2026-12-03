# Prompt: Aufgabenpool für die Reaktionsgleichung des Tages

Stand: 3.12.2026. Diesen Prompt in einer normalen Sitzung (Claude, ohne
Anchor) einfügen. Heraus kommt eine Datei `reaktionen-pool.json`, die im
Anchor-Chat geschickt wird; dort wird sie geprüft (`aufgabePruefen` in
`src/core/reaktionen.js`) und in `AUFGABEN` übernommen.

Am Ende des Prompts in eckigen Klammern eintragen, welche Themen gerade im
Unterricht dran sind. Ohne Angabe gibt es einen gemischten Vorrat.

---

```text
Du erstellst einen Aufgabenpool für eine Lern-App. Die App zeigt jeden Tag
eine chemische Reaktionsgleichung, die ich ausgleichen soll. Ich trage vor
jedem Teilchen die Zahl (Koeffizient) ein. Bei manchen Aufgaben fehlt
zusätzlich ein Produkt, dessen Formel ich selbst eintrage. Die App prüft
meine Lösung an der Atom- und Ladungsbilanz und verlangt die kleinsten
ganzen Zahlen. Über der Gleichung steht ein Titel, darunter in Worten, was
reagiert und was entsteht. Den Namen eines fehlenden Produkts zeigt die App
erst nach dem Lösen.

Ich bin am Technischen Gymnasium in Baden-Württemberg und schreibe 2028
Abitur. Die Aufgaben sollen zum Chemie-Unterricht der Oberstufe passen.

## Was du lieferst

Genau eine JSON-Datei mit dem Namen reaktionen-pool.json, ohne Text davor
oder danach, in diesem Format:

{
  "format": "anchor-reaktionen",
  "fassung": 1,
  "aufgaben": [
    {
      "id": "knallgas",
      "titel": "Knallgasreaktion",
      "thema": "Redoxreaktionen",
      "stufe": 1,
      "links": ["H2", "O2"],
      "rechts": ["H2O"],
      "loesung": [2, 1, 2],
      "namen": ["Wasserstoff", "Sauerstoff", "Wasser"]
    },
    {
      "id": "methan",
      "titel": "Verbrennung von Erdgas",
      "thema": "Verbrennung",
      "stufe": 1,
      "links": ["CH4", "O2"],
      "rechts": ["CO2", "H2O"],
      "loesung": [1, 2, 1, 2],
      "fehlt": 1,
      "namen": ["Methan", "Sauerstoff", "Kohlenstoffdioxid", "Wasser"]
    }
  ]
}

## Die Felder

- id: kurz, nur Kleinbuchstaben, Ziffern und Bindestriche, im ganzen Pool
  eindeutig. Nicht verwenden: knallgas, rost, methan, propan, aluminium,
  haber, natrium, neutralisation, ethanol, hochofen, silber (die gibt es schon).
- titel: worum es geht, kurz und ohne Formel, z. B. "Thermitverfahren",
  "Fällung von Silberchlorid", "Zink in Salzsäure".
- thema: einer dieser Werte: "Verbrennung", "Redoxreaktionen",
  "Säure-Base", "Fällung", "Elektrochemie", "Organik", "Technische Verfahren".
- stufe: 1 (zwei bis drei Teilchen, kleine Zahlen), 2 (vier Teilchen oder
  Zahlen bis etwa 6), 3 (Ionengleichungen mit Ladung, große Zahlen,
  Redox mit vielen Teilchen).
- links, rechts: Summenformeln als Text.
  - Indizes als normale Ziffern: "C3H8", "Fe2O3", "Ca(OH)2".
  - Klammern erlaubt, Kristallwasser mit Punkt: "CuSO4·5H2O".
  - Ladungen am Ende: "Na+", "Cl-", "Fe3+", "Cu2+". Bei mehratomigen Ionen
    mit Dach: "SO4^2-", "NO3^-", "MnO4^-", "Cr2O7^2-", "NH4^+".
  - Keine Aggregatzustände ((s), (aq) …), keine Pfeile, keine Leerzeichen,
    keine Koeffizienten in den Formeln.
- loesung: die kleinsten ganzen Koeffizienten, erst links, dann rechts,
  genau so viele Zahlen wie Formeln. 1 wird ausgeschrieben.
- fehlt (optional): Stelle in "rechts" (ab 0 gezählt), deren Formel ich
  selbst ergänzen soll. Nur bei Produkten, die man aus dem Unterricht
  kennen muss (Wasser, Kohlenstoffdioxid, Salze einer Neutralisation …),
  nie bei exotischen Stoffen. Etwa jede vierte Aufgabe.
- namen: deutsche Namen in Schulschreibweise, erst links, dann rechts, genau
  so viele wie Formeln. Ionen als "Silber-Ion", "Sulfat-Ion",
  "Eisen(III)-Ion"; Oxide mit Oxidationszahl, wo üblich ("Eisen(III)-oxid").

## Umfang und Mischung

- 60 Aufgaben.
- Stufe 1: etwa 20, Stufe 2: etwa 25, Stufe 3: etwa 15.
- Alle Themen vertreten; Schwerpunkt auf dem, was ich unten nenne.
- Nur Reaktionen, die chemisch wirklich so ablaufen. Keine erfundenen
  Stoffe, keine Gleichungen, die nur rechnerisch aufgehen.
- Ionengleichungen nur, wo die Ionen tatsächlich die Reaktion tragen
  (Fällung, Redox in Lösung).

## Prüfe jede Aufgabe, bevor du sie aufschreibst

1. Zähle für jedes Element die Atome links (Koeffizient mal Index,
   Klammern ausmultipliziert) und rechts. Sie müssen gleich sein.
2. Rechne die Ladung links und rechts aus. Sie muss gleich sein.
3. Prüfe, dass die Koeffizienten keinen gemeinsamen Teiler größer als 1
   haben.
4. Prüfe, dass "namen" und "loesung" so lang sind wie links + rechts.

Schreib diese Rechnung nicht in die Datei. Liefere nur das JSON.

Gerade im Unterricht: [Themen eintragen, z. B. "Redoxreihe, galvanische
Zellen, Elektrolyse" — oder leer lassen]
```

---

## Was danach passiert

1. Datei in den Anchor-Chat schicken.
2. Claude prüft jede Aufgabe mit `aufgabePruefen` (Bilanz, kleinste Zahlen,
   Namen, Titel) und nennt, was nicht stimmt.
3. Die brauchbaren kommen in `AUFGABEN`; `test/reaktionen.test.js` prüft
   jede noch einmal. `thema` und `stufe` werden bisher nicht ausgewertet,
   sind aber schon da, falls die Aufgabe später nach Thema oder Stufe
   ausgewählt werden soll.
