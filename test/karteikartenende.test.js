import test from "node:test";
import assert from "node:assert/strict";
import { karteikartenEnde } from "../src/core/karteikartenende.js";

const v = (id, richtig, muehe = false) => ({ id, richtig, muehe, grund: "erst" });

test("Karteikarten-Ende: je Karte zählt die letzte Antwort", () => {
  const e = karteikartenEnde({ verlauf: [v("a", true), v("b", false), v("c", true, true), v("b", true)] });
  assert.deepEqual(e.karten.map((k) => k.stand), ["gut", "gut", "muehe"]);
  assert.equal(e.gewusst, 3);
  assert.deepEqual(e.gruppen.map((g) => g.id), ["muehe"]);
});

test("Karteikarten-Ende: nicht gewusste zuerst, ohne Doppelte, ohne gelöschte", () => {
  const e = karteikartenEnde({
    verlauf: [v("a", false), v("b", false), v("b", false), v("b", true), v("c", true, true), v("weg", false)],
    da: (id) => id !== "weg", fehlerliste: ["a", "z"],
  });
  assert.deepEqual(e.gruppen, [
    { id: "offen", name: "Die nicht gewusste", ids: ["a"] },
    { id: "muehe", name: "Die mit Mühe", ids: ["c"] },
    { id: "beide", name: "Beide zusammen", ids: ["a", "c"] },
    { id: "wackelig", name: "Dazu die mehrmals falschen", ids: ["a", "b"] },
    { id: "frueher", name: "Alle falschen der letzten Wochen", ids: ["a", "z"] },
  ]);
});

test("Karteikarten-Ende: alles gewusst, nichts anzubieten", () => {
  assert.deepEqual(karteikartenEnde({ verlauf: [v("a", true)] }).gruppen, []);
});
