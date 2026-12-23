/* Zeilen vom Foto an der Spaltengrenze teilen (core/ocr.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { ausText, nachSpalten, zuKarten } from "../src/core/ocr.js";

/* Ein Wort ab x, zwanzig Punkte je Buchstabe. */
const wort = (text, x0) => ({ text, x0, x1: x0 + text.length * 20 });
const zeile = (...w) => ({ text: w.map((x) => x.text).join(" "), woerter: w });

test("Vokabelliste mit kurzen Zeilen wird geteilt", () => {
  const liste = [
    zeile(wort("house", 40), wort("das", 500), wort("Haus", 570)),
    zeile(wort("garden", 40), wort("der", 500), wort("Garten", 570)),
  ];
  assert.deepEqual(zuKarten({ zeilen: liste }), [
    { term: "house", definition: "das Haus" }, { term: "garden", definition: "der Garten" }]);
  assert.deepEqual(nachSpalten([zeile(wort("house", 40), wort("Haus", 500))]), [{ term: "house", definition: "Haus" }]);
});

test("Fließtext bleibt ganz, auch bei etwas weiten Wortlücken", () => {
  const satz = zeile(wort("Der", 0), wort("Wille", 85), wort("ist", 215), wort("frei", 290));
  assert.deepEqual(nachSpalten([satz]), [{ term: "Der Wille ist frei", definition: "" }]);
  assert.deepEqual(nachSpalten([{ text: "leer", woerter: [] }]), [{ term: "leer", definition: "" }]);
});

test("Abwechselnd gelesen geht eine letzte einzelne Zeile nicht verloren", () => {
  assert.deepEqual(ausText("eins\nzwei\ndrei", "wechselnd"), [{ term: "eins", definition: "zwei" }, { term: "drei", definition: "" }]);
});
