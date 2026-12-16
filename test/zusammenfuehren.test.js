/* Stapel zusammenführen (zusammenfuehrenPlan in core/abschnitte.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { zusammenfuehrenPlan } from "../src/core/abschnitte.js";

test("zusammenfuehrenPlan: Quellen werden Abschnitte, Karten behalten Kennung", () => {
  let n = 0;
  const ziel = { id: "z", title: "Ziel", abschnitte: [] };
  const a = { id: "a", title: "Kapitel 1" };
  const b = { id: "b", title: "Kapitel 2", abschnitte: [{ id: "x", titel: "Teil" }] };
  const karten = [
    { id: "z1", setId: "z", order: 0 }, { id: "z2", setId: "z", order: 4 },
    { id: "a2", setId: "a", order: 1 }, { id: "a1", setId: "a", order: 0 },
    { id: "b1", setId: "b", order: 0 }, { id: "b2", setId: "b", order: 1, abschnitt: "x" },
    { id: "weg", setId: "a", order: 2, deleted: true },
  ];
  const p = zusammenfuehrenPlan(ziel, [a, b, ziel], karten, () => "n" + (++n));
  assert.deepEqual(p.abschnitte.map((x) => x.titel), ["Kapitel 1", "Kapitel 2", "Kapitel 2 · Teil"]);
  assert.deepEqual(p.aenderungen.map((x) => [x.id, x.abschnitt, x.order]),
    [["a1", "n1", 5], ["a2", "n1", 6], ["b1", "n2", 7], ["b2", "n3", 8]]);
  assert.ok(p.aenderungen.every((x) => x.setId === "z"));
});
