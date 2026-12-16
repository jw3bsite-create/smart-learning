/* Diagramm beschriften (diagrammKarten, lesereihenfolge in core/masken.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { diagrammKarten, lesereihenfolge } from "../src/core/masken.js";

const m = (id, x, y) => ({ id, x, y, b: 0.1, h: 0.05 });

test("lesereihenfolge: Zeile für Zeile, links nach rechts", () => {
  const r = lesereihenfolge([m("c", 0.1, 0.5), m("b", 0.6, 0.1), m("a", 0.1, 0.11)]);
  assert.deepEqual(r.map((x) => x.id), ["a", "b", "c"]);
});

test("diagrammKarten: je Begriff eine Karte mit allen Masken und der Nummer", () => {
  const karten = diagrammKarten("bild1", [m("c", 0.1, 0.5), m("a", 0.1, 0.1), m("b", 0.6, 0.1)],
    { a: "Kern", b: " ", c: "Membran" });
  assert.equal(karten.length, 2);
  assert.deepEqual(karten.map((k) => [k.term, k.definition, k.diagramm.nummer]),
    [["Was steht bei 1?", "Kern", 1], ["Was steht bei 3?", "Membran", 3]]);
  assert.equal(karten[0].termImage, "bild1");
  assert.equal(karten[0].masken.bild1.length, 3, "auch die Maske ohne Begriff deckt weiter zu");
});
