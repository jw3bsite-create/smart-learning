/*
 * Prompt für einen Aufgabenpool der Reaktionsgleichung des Tages
 * (Wunsch des Nutzers, 3.12.2026: „falls ich mal mehr durchgehen will“).
 *
 * Er wird in einer gewöhnlichen Sitzung mit einem Sprachmodell eingefügt,
 * nicht in der App — die App hat kein offenes Chatfenster (Regel 5). Heraus
 * kommt eine Datei `reaktionen-pool.json`; im Anchor-Chat wird jede Aufgabe
 * mit `aufgabePruefen` geprüft und in `AUFGABEN` übernommen.
 *
 * Die Liste der schon vorhandenen Kennungen wird aus `AUFGABEN` gebildet,
 * damit sie nie veraltet. Nur Abiturniveau: Was darüber hinausgeht, steht
 * ausdrücklich auf der Verbotsliste.
 */

import { AUFGABEN, STUFEN } from "./reaktionen.js";

/* Was eine Stufe heißt — dieselben Sätze im Prompt und in der Notiz. */
export const STUFEN_BESCHREIBUNG = {
  1: "leicht: zwei bis vier Teilchen, Zahlen bis 4. Verbrennung kleiner Stoffe, Metall mit Sauerstoff oder Säure, "
    + "einfache Neutralisation, Fällung aus zwei Ionen, Veresterung.",
  2: "mittel: vier bis fünf Teilchen, Zahlen bis etwa 8. Verbrennung von Alkanen und Alkoholen, Thermit, Hochofen, "
    + "mehrprotonige Säuren, Batterien und Akkus, Elektrolyse, einfache Redoxreaktionen mit Ionen.",
  3: "schwer: Redoxreaktionen in saurer Lösung mit Oxonium-Ionen (Permanganat, Dichromat), Metalle in oxidierenden "
    + "Säuren, Ostwaldverfahren, Verbrennung langer Kohlenwasserstoffe; Zahlen bis etwa 25.",
};

/** Wie viele Aufgaben je Stufe, je nach Wahl. */
function mischung(stufe) {
  const s = STUFEN.find((x) => x.id === stufe)?.stufe;
  if (s) return "- 40 Aufgaben, alle mit \"stufe\": " + s + ".";
  return "- 60 Aufgaben: etwa 20 mit Stufe 1, 25 mit Stufe 2, 15 mit Stufe 3.";
}

/**
 * Baut den Prompt.
 * @param stufe   "alle" | "leicht" | "mittel" | "schwer"
 * @param themen  was gerade im Unterricht dran ist (darf leer sein)
 */
export function reaktionenPrompt({ stufe = "alle", themen = "" } = {}) {
  const ids = AUFGABEN.map((a) => a.id).join(", ");
  return `Du erstellst einen Aufgabenpool für eine Lern-App. Die App zeigt jeden Tag
eine chemische Reaktionsgleichung, die ich ausgleichen soll. Ich trage vor
jedem Teilchen die Zahl (Koeffizient) ein. Bei manchen Aufgaben fehlt
zusätzlich ein Produkt, dessen Formel ich selbst eintrage. Die App prüft
meine Lösung an der Atom- und Ladungsbilanz und verlangt die kleinsten
ganzen Zahlen. Über der Gleichung steht ein Titel, darunter in Worten, was
reagiert und was entsteht. Den Namen eines fehlenden Produkts zeigt die App
erst nach dem Lösen. Ich kann die Schwierigkeit wählen: leicht, mittel, schwer.

Ich bin am Technischen Gymnasium in Baden-Württemberg und schreibe 2028
Abitur.

## Nur Abiturniveau

Jede Aufgabe muss so im Chemie-Unterricht der Oberstufe (Kursstufe) oder im
Abitur vorkommen können. Auch "schwer" bleibt Abiturstoff.

Nicht verwenden:
- Komplexverbindungen und Komplexliganden (z. B. [Cu(NH3)4]2+, Hexacyanoferrat)
- Disproportionierungen exotischer Stoffe, Halogenoxosäuren außer Hypochlorit
- Thiosulfat, Iodometrie, Peroxodisulfat, Hydrazin
- Reaktionen in alkalischer Lösung mit Hydroxid als Ausgleich bei
  mehrstufiger Redox (nur sauer mit H3O+)
- Gleichungen mit mehr als sechs Teilchen oder Zahlen über 25
- Organische Reaktionen außer Verbrennung, Veresterung, Verseifung,
  Oxidation von Alkoholen mit Sauerstoff und Gärung
- Stoffe, die man im Unterricht nicht kennenlernt

## Die drei Stufen

- ${STUFEN_BESCHREIBUNG[1]}
- ${STUFEN_BESCHREIBUNG[2]}
- ${STUFEN_BESCHREIBUNG[3]}

## Was du lieferst

Genau eine JSON-Datei mit dem Namen reaktionen-pool.json, ohne Text davor
oder danach, in diesem Format:

{
  "format": "anchor-reaktionen",
  "fassung": 1,
  "aufgaben": [
    {
      "id": "zink-schwefel",
      "titel": "Zink in verdünnter Schwefelsäure",
      "thema": "Redoxreaktionen",
      "stufe": 1,
      "links": ["Zn", "H2SO4"],
      "rechts": ["ZnSO4", "H2"],
      "loesung": [1, 1, 1, 1],
      "namen": ["Zink", "Schwefelsäure", "Zinksulfat", "Wasserstoff"]
    },
    {
      "id": "butan",
      "titel": "Verbrennung von Butan",
      "thema": "Verbrennung",
      "stufe": 2,
      "links": ["C4H10", "O2"],
      "rechts": ["CO2", "H2O"],
      "loesung": [2, 13, 8, 10],
      "fehlt": 1,
      "namen": ["Butan", "Sauerstoff", "Kohlenstoffdioxid", "Wasser"]
    }
  ]
}

(Die beiden Beispiele nicht in den Pool übernehmen.)

## Die Felder

- id: kurz, nur Kleinbuchstaben, Ziffern und Bindestriche, im ganzen Pool
  eindeutig. Diese gibt es schon und dürfen nicht vorkommen:
  ${ids}, zink-schwefel, butan.
- titel: worum es geht, kurz und ohne Formel, z. B. "Thermitverfahren",
  "Fällung von Silberchlorid", "Zink in Salzsäure".
- thema: einer dieser Werte: "Verbrennung", "Redoxreaktionen",
  "Säure-Base", "Fällung", "Elektrochemie", "Organik", "Technische Verfahren".
- stufe: 1 (leicht), 2 (mittel) oder 3 (schwer), wie oben beschrieben.
- links, rechts: Summenformeln als Text.
  - Indizes als normale Ziffern: "C3H8", "Fe2O3", "Ca(OH)2".
  - Klammern erlaubt, Kristallwasser mit Punkt: "CuSO4·5H2O".
  - Ladungen am Ende: "Na+", "Cl-", "Fe3+", "Cu2+", "H3O+". Bei mehratomigen
    Ionen mit Dach: "SO4^2-", "NO3^-", "MnO4^-", "Cr2O7^2-", "NH4^+".
  - Keine Aggregatzustände ((s), (aq) …), keine Pfeile, keine Leerzeichen,
    keine Koeffizienten in den Formeln, keine Elektronen (e-).
- loesung: die kleinsten ganzen Koeffizienten, erst links, dann rechts,
  genau so viele Zahlen wie Formeln. 1 wird ausgeschrieben.
- fehlt (optional): Stelle in "rechts" (ab 0 gezählt), deren Formel ich
  selbst ergänzen soll. Nur bei Produkten, die man aus dem Unterricht
  kennen muss (Wasser, Kohlenstoffdioxid, Salze einer Neutralisation …),
  nie bei exotischen Stoffen. Etwa jede vierte Aufgabe.
- namen: deutsche Namen in Schulschreibweise, erst links, dann rechts, genau
  so viele wie Formeln. Ionen als "Silber-Ion", "Sulfat-Ion",
  "Eisen(III)-Ion", "Oxonium-Ion"; Oxide mit Oxidationszahl, wo üblich
  ("Eisen(III)-oxid").

## Umfang und Mischung

${mischung(stufe)}
- Alle Themen vertreten, soweit die Stufe sie hergibt; Schwerpunkt auf dem,
  was ich unten nenne.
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
5. Prüfe, dass die Aufgabe zur angegebenen Stufe passt und Abiturstoff ist.

Schreib diese Rechnung nicht in die Datei. Liefere nur das JSON.

Gerade im Unterricht: ${themen.trim() || "[Themen eintragen, z. B. \"Redoxreihe, galvanische Zellen, Elektrolyse\" — oder leer lassen]"}
`;
}
