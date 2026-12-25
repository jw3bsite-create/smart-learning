/*
 * Kernpunkt-Abgleich (M1, core/kernpunkte.js, 1.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { gliederung, kernpunkte, ohneKernpunkte, vorbelegung, ohneLeicht, kernpunktDaten } from "../src/core/kernpunkte.js";
import { erwartungshorizont } from "../src/core/aufgabe.js";
import { gleichwertig } from "../src/core/text.js";
import { modiFuer } from "../src/modes/modi.js";

const rueckseite = "Kant, Kritik der reinen Vernunft\n• Anschauung und Begriff\n  •   Synthesis \n•\nkein Punkt • mittendrin";

test("Kernpunkte sind Zeilen, die mit • beginnen", () => {
  assert.deepEqual(kernpunkte(rueckseite), ["Anschauung und Begriff", "Synthesis"]);
  assert.equal(ohneKernpunkte(rueckseite), "Kant, Kritik der reinen Vernunft\nkein Punkt • mittendrin");
  assert.deepEqual(kernpunkte("Paris"), [], "Karten ohne • bleiben, wie sie sind");
  assert.deepEqual(kernpunkte(null), []);
});

test("Vorbelegung: alle = Gut, mindestens die Hälfte = Schwer, sonst Nochmal", () => {
  assert.equal(vorbelegung(0, 0), null, "ohne Kernpunkte keine Vorbelegung");
  assert.equal(vorbelegung(3, 3), 3);
  assert.equal(vorbelegung(3, 2), 2);
  assert.equal(vorbelegung(4, 2), 2);
  assert.equal(vorbelegung(3, 1), 1);
  assert.equal(vorbelegung(1, 0), 1);
});

test("Leicht erst, wenn alle Punkte abgehakt sind; ohne Kernpunkte immer", () => {
  assert.equal(ohneLeicht(3, 0), "Erst wenn alle Punkte sitzen");
  assert.equal(ohneLeicht(3, 2), "Erst wenn alle Punkte sitzen");
  assert.equal(ohneLeicht(3, 3), null);
  assert.equal(ohneLeicht(0, 0), null, "Vokabeln: wie bisher");
});

test("gespeichert: Zahl, abgehakt, vorbelegt, gewählt", () => {
  assert.deepEqual(kernpunktDaten(3, 2, 1), { anzahl: 3, abgehakt: 2, vorbelegt: 2, gewaehlt: 1 });
  assert.equal(kernpunktDaten(0, 0, 3), null);
});

test("Mit Hinweis kein Leicht, auch ohne Kernpunkte", () => {
  assert.equal(ohneLeicht(0, 0, true), "Nicht mit Hinweis");
  assert.equal(ohneLeicht(3, 3, true), "Nicht mit Hinweis", "auch wenn alle Punkte sitzen");
  assert.equal(ohneLeicht(3, 0, true), "Nicht mit Hinweis", "der Grund, an dem sich nichts mehr ändert");
});

/* Zeilen, die eine Liste werden, mit ihren Punkten; die Reihenfolge des Textes bleibt. */
const LISTEN = {
  "Striche": ["- Salzarm\n- Leitfähigkeit unter 5 µS\n- pH 7", ["Salzarm", "Leitfähigkeit unter 5 µS", "pH 7"]],
  "Halbgeviertstriche und Sternchen": ["– billig\n* schnell", ["billig", "schnell"]],
  "Striche nach einem Satz": ["Drei Folgen:\n- Hunger\n- Flucht", ["Hunger", "Flucht"]],
  "Formeln hinter Strichen": ["- $x_1 = 2$\n- $x_2 = 3$", ["$x_1 = 2$", "$x_2 = 3$"]],
  "lange Zeilen hinter Strichen": ["- Der Kaiser verliert seine Macht über die Fürsten im Reich, die nun selbst entscheiden.\n- Es gibt keinen gemeinsamen Feind mehr.",
    ["Der Kaiser verliert seine Macht über die Fürsten im Reich, die nun selbst entscheiden.", "Es gibt keinen gemeinsamen Feind mehr."]],
  "kurze Zeilen": ["Salzarm\nLeitfähigkeit unter 5 µS\npH 7", ["Salzarm", "Leitfähigkeit unter 5 µS", "pH 7"]],
  "klein geschrieben": ["allgemein\nunmittelbar\nfrei\ngleich\ngeheim", ["allgemein", "unmittelbar", "frei", "gleich", "geheim"]],
  "kurze Sätze": ["Er steigt.\nEr fällt.\nEr bleibt gleich.", ["Er steigt.", "Er fällt.", "Er bleibt gleich."]],
  "Überschrift und kurze Zeilen": ["Vorteile:\nBillig\nSchnell\nLeicht", ["Billig", "Schnell", "Leicht"]],
  "gleiche Nachsilben sind kein Reim": ["Schutz der eigenen Wohnung\nFreiheit der eigenen Meinung\nRecht auf Versammlung\nWahl der Berufsbildung",
    ["Schutz der eigenen Wohnung", "Freiheit der eigenen Meinung", "Recht auf Versammlung", "Wahl der Berufsbildung"]],
  "Leerzeile zwischen allen": ["Kohle\n\nStahl\n\nErz", ["Kohle", "Stahl", "Erz"]],
  "Punkte und Striche gemischt": ["• Vorteil\n- billig", ["Vorteil", "billig"]],
  "Eingerücktes gehört zur Zeile darüber": ["• Vorteil\n  vor allem für Arme\n• Nachteil", ["Vorteil\nvor allem für Arme", "Nachteil"]],
};
for (const [name, [text, punkte]] of Object.entries(LISTEN)) test("Liste: " + name, () => assert.deepEqual(kernpunkte(text), punkte));

/* Was keine Liste ist, geht unverändert durch: ein Absatz, nichts abzuhaken. */
const KEINE_LISTE = {
  "ein Wort": "Paris",
  "zwei kurze Zeilen": "der Koffer\ndie Koffer",
  "ein langer Satz": "Grund sind die Napoleonischen Kriege und der Druck der Fürsten, die sich 1806 vom Reich lossagen und den Rheinbund gründen.",
  "ein Satz in Zeilen": "Grund sind die\nNapoleonischen Kriege und\nder Druck der Fürsten",
  "ein Satz mit Punkt am Ende": "Zuerst kommt der Zünder\nDann brennt das Gemisch\nAm Ende steht der Kolben.",
  "ein Gedicht mit Kommas": "Es war, als hätt der Himmel\nDie Erde still geküsst,\nDass sie im Blütenschimmer\nVon ihm nun träumen müsst.",
  "ein Gedicht ohne Zeichen": "Dunkel wars der Mond schien helle\nSchnee lag auf der grünen Flur\nAls ein Wagen blitzesschnelle\nLangsam um die Ecke fuhr",
  "ein Rechenweg": "2x + 6 = 10\n2x = 4\nx = 2",
  "eine Rechnung mit Minus am Anfang": "3x² + 2x\n- 5x + 6\n- 4",
  "Terme": "$x^2 + 1$\n$x^2 - 1$\n$2x$",
  "ein Formelblock": "Es gilt:\n$$\na^2 + b^2 = c^2\n$$",
  "nummerierte Schritte": "1. Ableiten\n2. Null setzen\n3. Prüfen",
  "Code": "for i in range(3):\n    print(i)\nprint(summe)",
  "eine Abfrage": "SELECT name\nFROM kunde\nWHERE ort",
  "Absätze": "Erster Gedanke\nnoch dazu\n\nZweiter Gedanke",
  "eine Zeile ist lang": "Kohle\nStahl\nDas Erz wird aus Schweden eingeführt, weil die eigenen Vorkommen längst nicht mehr reichen.",
  "ein Zitat mit Namen": "Der Mensch ist frei geboren.\n– Jean-Jacques Rousseau",
  "ein Zitat über drei Zeilen": "„Habe Mut\nDich deines Verstandes\nZu bedienen“",
  "eine negative Zahl": "- 5",
  "Jahreszahlen": "1789\n1848\n1918",
};
for (const [name, text] of Object.entries(KEINE_LISTE)) test("Keine Liste: " + name, () => {
  assert.deepEqual(gliederung(text), [{ absatz: text }]);
  assert.deepEqual(kernpunkte(text), []);
});

test("Zwei Listen mit Überschriften bleiben in ihrer Reihenfolge", () => {
  assert.deepEqual(gliederung("Vorteile:\n- billig\n- schnell\n\nNachteile:\n- laut"),
    [{ absatz: "Vorteile:" }, { liste: ["billig", "schnell"] }, { absatz: "Nachteile:" }, { liste: ["laut"] }]);
});

test("Rechenwege und Lückentexte kennen nur „•“", () => {
  for (const art of ["mehrschritt", "cloze"]) {
    assert.deepEqual(kernpunkte("Kohle\nStahl\nErz", art), []);
    assert.deepEqual(kernpunkte("- Kohle\n- Stahl", art), []);
    assert.deepEqual(kernpunkte("• Kohle\n• Stahl", art), ["Kohle", "Stahl"]);
  }
});

test("Erwartungshorizont: Mit „•“ zählen Striche darunter keine eigenen Punkte, ohne „•“ gelten sie", () => {
  assert.deepEqual(erwartungshorizont("• (3) nennt zwei Gründe\n  - Hunger\n  - Krieg\n• (2) ordnet ein").map((h) => h.punkte), [3, 2]);
  assert.deepEqual(erwartungshorizont("- (3) nennt zwei Gründe\n- (2) ordnet ein"), [{ text: "nennt zwei Gründe", punkte: 3 }, { text: "ordnet ein", punkte: 2 }]);
});

test("Getippt und Karte: Das Zeichen am Zeilenanfang macht keinen Unterschied", () => {
  for (const zeichen of ["•", "-", "–"]) assert.ok(gleichwertig("Kohle, Stahl", zeichen + " Kohle\n" + zeichen + " Stahl"), zeichen);
});

test("„Thema abrufen“ steht da, sobald es etwas abzuhaken gibt", () => {
  const hat = (karte) => modiFuer([karte]).some((m) => m.id === "thema");
  assert.ok(hat({ definition: "- Kohle\n- Stahl" }));
  assert.ok(!hat({ definition: "Kohle und Stahl" }));
  assert.ok(!hat({ art: "mehrschritt", definition: "• Kohle" }));
});
