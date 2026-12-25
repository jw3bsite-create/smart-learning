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

const MEHRERES = "Welche Eigenschaften hat das?";
/* Zeilen, die eine Liste werden, mit ihren Punkten; die Reihenfolge des Textes bleibt. */
const LISTEN = {
  "Striche": ["- Salzarm\n- Leitfähigkeit unter 5 µS\n- pH 7", ["Salzarm", "Leitfähigkeit unter 5 µS", "pH 7"]],
  "Halbgeviertstriche und Sternchen": ["– billig\n* schnell", ["billig", "schnell"]],
  "Striche nach einem Satz": ["Drei Folgen:\n- Hunger\n- Flucht", ["Hunger", "Flucht"]],
  "lange Zeilen hinter Strichen": ["- Der Kaiser verliert seine Macht über die Fürsten im Reich, die nun selbst entscheiden.\n- Es gibt keinen gemeinsamen Feind mehr.",
    ["Der Kaiser verliert seine Macht über die Fürsten im Reich, die nun selbst entscheiden.", "Es gibt keinen gemeinsamen Feind mehr."]],
  "kurze Zeilen": ["Salzarm\nLeitfähigkeit unter 5 µS\npH 7", ["Salzarm", "Leitfähigkeit unter 5 µS", "pH 7"]],
  "groß und klein gemischt": ["Salzarm\nLeitfähigkeit unter 5 µS\nkaum Mineralien", ["Salzarm", "Leitfähigkeit unter 5 µS", "kaum Mineralien"]],
  "klein geschrieben": ["allgemein\nunmittelbar\nfrei\ngleich\ngeheim", ["allgemein", "unmittelbar", "frei", "gleich", "geheim"]],
  "Überschrift und kurze Zeilen": ["Vorteile:\nBillig\nSchnell\nLeicht", ["Billig", "Schnell", "Leicht"]],
  "gleiche Nachsilben sind kein Reim": ["Schutz der eigenen Wohnung\nFreiheit der eigenen Meinung\nRecht auf Versammlung\nWahl der Berufsbildung",
    ["Schutz der eigenen Wohnung", "Freiheit der eigenen Meinung", "Recht auf Versammlung", "Wahl der Berufsbildung"]],
  "Leerzeile zwischen allen": ["Kohle\n\nStahl\n\nErz", ["Kohle", "Stahl", "Erz"]],
  "Punkte und Striche gemischt": ["• Vorteil\n- billig", ["Vorteil", "billig"]],
  "Eingerücktes gehört zur Zeile darüber": ["• Vorteil\n  vor allem für Arme\n• Nachteil", ["Vorteil\nvor allem für Arme", "Nachteil"]],
};
for (const [name, [text, punkte]] of Object.entries(LISTEN)) test("Liste: " + name, () => assert.deepEqual(kernpunkte(text, "frei", MEHRERES), punkte));

/* Was keine Liste ist, geht unverändert durch: ein Absatz, nichts abzuhaken. */
const KEINE_LISTE = {
  "ein Wort": "Paris",
  "zwei kurze Zeilen": "der Koffer\ndie Koffer",
  "ein langer Satz": "Grund sind die Napoleonischen Kriege und der Druck der Fürsten, die sich 1806 vom Reich lossagen und den Rheinbund gründen.",
  "ein Satz in Zeilen": "Grund sind die\nNapoleonischen Kriege und\nder Druck der Fürsten",
  "ein Satz, der klein weitergeht": "Der Kaiser verliert Macht\nüber die Fürsten im Reich\nund legt die Krone nieder",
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
  for (const frage of [undefined, MEHRERES]) assert.deepEqual(gliederung(text, "frei", frage), [{ absatz: text }]);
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

/* Ein Zeichen, das Bedeutung tragen kann, fällt nie weg: Hier bleibt der ganze Text, wie er ist. */
const MINUS = ["Nullstellen:\n- 3\n- 5", "Oxidationszahl:\n- II bei Sauerstoff\n- III bei Stickstoff", "- x + 3 = 5\n- x = 2", "- 273 °C, kälter geht es nicht\n- überall gleich", "- 18 °C\n- 4 °C", "Ruhepotential:\n- 70 mV innen negativ geladen",
  "$3x^2$\n- $5x$", "- $x_1 = 2$\n- $x_2 = 3$", "Terme:\n- $x_1$ ist klein\n- wächst", "- 2x + 3\n- 2x - 3", "- x² + 4x\n- 3 = 0", "f(x):\n- sin(x)\n- cos(x)", "- (a + b)\n- (a - b)", "- a\n- b", "- kx²\n- mx²", "5x²\n- abc\n- abd",
  "Reste:\n- ab\n- xy", "– 5 e⁻\n– 3 e⁻", "* 1749 in Frankfurt\n* 1759 in Marbach", "Vorteile:\n- billig\n- 3 Leute reichen", "- √2 ist die Lösung\n- nicht mehr",
  "Es gilt:\n- Kraft = Masse mal Beschleunigung\n- überall", "Endungen:\n-o\n-as\n-a", "-Salzarm\n-klar\n-kalt"];
test("Das Minus bleibt stehen: Eine Zahl, Formel, Variable oder Gleichung hinter einem Strich, und nichts davon ist eine Liste", () => {
  for (const text of MINUS) for (const frage of [undefined, "Welche Eigenschaften?"]) assert.deepEqual(gliederung(text, "frei", frage), [{ absatz: text }], text);
});

test("Gedankenstriche sind keine Aufzählung", () => {
  for (const text of ["– Kommst du mit?\n– Nein, heute nicht.\n– Schade.", "– ¿Qué tal?\n– Bien, gracias.", "Der Mensch ist frei\n– Rousseau, Vom Gesellschaftsvertrag, erstes Kapitel",
    "Der Kaiser – mächtig wie nie\n– verlor sein ganzes Land im Krieg", "Er sagte\n- ohne zu zögern -\ndass er geht"]) assert.deepEqual(gliederung(text), [{ absatz: text }], text);
});

test("Umbrochene Strichzeilen gehören zum Punkt davor, Überschriften nicht", () => {
  assert.deepEqual(kernpunkte("- Der Kaiser verliert seine Macht\nüber die Fürsten\n- Es gibt keinen Feind"), ["Der Kaiser verliert seine Macht über die Fürsten", "Es gibt keinen Feind"]);
  assert.deepEqual(kernpunkte("- Das Reich zerfällt in viele kleine\nStaaten ohne gemeinsamen Kaiser\n- Es gibt keinen Feind"), ["Das Reich zerfällt in viele kleine Staaten ohne gemeinsamen Kaiser", "Es gibt keinen Feind"]);
  assert.deepEqual(gliederung("Vorteile\n- billig\n- schnell\nNachteile\n- laut"), [{ absatz: "Vorteile" }, { liste: ["billig", "schnell"] }, { absatz: "Nachteile" }, { liste: ["laut"] }]);
});

/* Kurze Zeilen ohne Zeichen: nur, wenn nach Mehrerem gefragt ist, und auch dann nicht jede. */
test("Kurze Zeilen werden nur zur Liste, wenn die Frage nach Mehrerem fragt", () => {
  const text = "Haus\nWohnung\nHeim";
  for (const frage of ["Welche Eigenschaften hat Wasser?", "Nenne die Wahlgrundsätze", "Was sind die Folgen?", "Drei Gewalten", "Was gehört zu einer Analyse?", "Vorteile der Kohle", "Woraus besteht Luft?", "Folgen des Vertrags von Versailles"])
    assert.equal(kernpunkte(text, "frei", frage).length, 3, frage);
  for (const frage of [undefined, null, "la casa", "casa", "Wie beginnt das Gedicht?", "Wie heißt die Konjugation von hablar?", "Osmose", "Welche Verse folgen?", "Welche vier Zeilen eröffnen das Nachtlied?", "Nenne ein Haiku von Bashō", "Was heißt casa?", "Übersetze drei Wörter"])
    assert.deepEqual(gliederung(text, "frei", frage), [{ absatz: text }], String(frage));
  assert.equal(kernpunkte("- Haus\n- Wohnung", "frei", "la casa").length, 2, "mit Zeichen gilt die Frage nicht");
});
const TROTZDEM_NICHT = {
  "Monotonie": "steigend für x < 0\nfallend für 0 < x < 2\nsteigend für x > 2",
  "Konjugation": "hablo\nhablas\nhabla\nhablamos\nhabláis\nhablan",
  "Konjugation mit Fürwort": "yo hablo\ntú hablas\nél habla",
  "Pseudocode": "wenn x groesser 5\ndann Ausgabe ja\nsonst Ausgabe nein",
  "Struktogramm": "Wiederhole bis fertig\nEingabe zahl\nAusgabe zahl",
  "ganze Sätze": "Osmose ist Diffusion durch eine Membran.\nWasser strömt zum Konzentrierten.\nDie Membran hält Salz zurück.",
  "ganze Sätze ohne Punkt": "Er war König von Preußen\nEr führte drei Kriege\nEr starb 1786 in Potsdam",
  "Gespräch mit Namen": "Anna: Hallo\nBen: Hi\nAnna: Los",
  "Gleichungen": "Zn → Zn2+ + 2 e-\nCu2+ + 2 e- → Cu\nZn + Cu2+ → Zn2+ + Cu",
};
for (const [name, text] of Object.entries(TROTZDEM_NICHT)) test("Auch auf eine Frage nach Mehrerem keine Liste: " + name, () => assert.deepEqual(gliederung(text, "frei", MEHRERES), [{ absatz: text }]));

test("Kein Text hält die App auf, auch kein sehr langer", () => {
  const n = 5000, texte = ["Artikel 1\n- DIE WÜRDE DES MENSCHEN IST UNANTASTBAR (GG)", "Artikel 1\n- " + "A".repeat(n) + " (GG)", "A".repeat(n) + "\n" + "A".repeat(n), "- " + "Ab, ".repeat(n / 4) + "(",
    "x" + " ".repeat(n) + "x", "- a" + " ".repeat(n) + "b\n-" + " ".repeat(n), ":" + " ".repeat(n) + "x\ny\nz", "$".repeat(n), "$ " .repeat(n / 2) + "=", "a\n".repeat(n / 2), "- ab cd\nwas\n".repeat(n / 10),
    "ae".repeat(n / 2) + "\nb c d\ne f g\nh i j", "„".repeat(n), "(".repeat(n), "1.".repeat(n / 2), "\n".repeat(n), "Vor-".repeat(n / 4)];
  for (const text of texte) for (const frage of [undefined, MEHRERES, text]) for (const art of ["frei", "aufgabe"]) {
    const beginn = performance.now();
    gliederung(text, art, frage); erwartungshorizont(text);
    assert.ok(performance.now() - beginn < 250, Math.round(performance.now() - beginn) + " ms: " + JSON.stringify(text.slice(0, 40)));
  }
});
