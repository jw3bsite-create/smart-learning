/* Karten als Tabelle: Keine Zelle wird im Tabellenprogramm zur Formel, und beim Einlesen steht wieder der alte Text da. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { alsCsv, alsCsvMitPlan, csvLesen } from "../src/core/importer.js";
import { stapeldateiLesen } from "../src/core/stapeldatei.js";
import { listeLesen } from "../src/core/einlesen.js";

const TEXTE = ["-5", "=", "+", "@", "=1+1", "+3 °C", "-ung", "@home", " =x", "＝1", "'=x", "'-ing' form", "'\u00A0=x", "'\u00A0Zitat", "a-b", "x = 2", "– Strich",
  "=\"a\";\"b\"", "- eins\n- zwei"];
const karten = TEXTE.map((t, i) => ({ id: "k" + i, term: t, definition: "zu " + i, hint: t }));
const umgedreht = TEXTE.map((t, i) => ({ id: "r" + i, term: "zu " + i, definition: t }));

test("keine Zelle beginnt wie eine Formel", () => {
  /* Selbst gelesen und nicht mit csvLesen: Das nähme den Schutz ja wieder weg. */
  for (const csv of [alsCsv(karten), alsCsv(umgedreht), alsCsvMitPlan(karten)])
    for (const [, zelle] of csv.matchAll(/(?:^|,)"((?:[^"]|"")*)"(?=,|\n|$)/gm)) assert.doesNotMatch(zelle, /^\s*[=+\-@＝＋－＠]/, zelle);
});

test("beim Lesen der Tabelle kommt genau der alte Text heraus", () => {
  assert.deepEqual(csvLesen(alsCsv(karten)).map((z) => z[0]), TEXTE);
  assert.deepEqual(csvLesen(alsCsv(umgedreht)).map((z) => z[1]), TEXTE);
  assert.deepEqual(csvLesen(alsCsvMitPlan(karten)).slice(1).map((z) => [z[2], z[4]]), TEXTE.map((t) => [t, t]));
});

test("auch als Stapeldatei eingelesen, mit und ohne Lernstand", () => {
  const erwartet = TEXTE.map((t) => t.trim());
  for (const csv of [alsCsv(umgedreht), "\ufeff" + alsCsvMitPlan(umgedreht)]) {
    const { stapel, fehler } = stapeldateiLesen(csv, { dateiname: "t.csv" });
    assert.deepEqual(fehler, []);
    assert.deepEqual(stapel.karten.map((k) => k.definition), erwartet);
  }
});

test("aus dem Tabellenprogramm kopiert und eingefügt: ebenso", () => {
  const { paare } = listeLesen("'\u00A0-5\tminus fünf\n'\u00A0=\tgleich\nplus\t'\u00A0+");
  assert.deepEqual(paare, [{ term: "-5", definition: "minus fünf" }, { term: "=", definition: "gleich" }, { term: "plus", definition: "+" }]);
});

test("gewöhnlicher Text bleibt in der Datei, wie er ist", () => {
  assert.equal(alsCsv([{ term: "Haus, das", definition: "l'eau" }]), '"Haus, das","l\'eau"');
});
