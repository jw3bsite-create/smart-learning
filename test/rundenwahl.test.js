import { test } from "node:test";
import assert from "node:assert/strict";
import { mengenFuer, umfangVon, VORGABE_MENGE } from "../src/core/rundenwahl.js";
import { fehlerVonGestern } from "../src/core/fehler.js";

test("eine Runde hat ohne Wahl fünf Karten", () => {
  assert.equal(umfangVon(VORGABE_MENGE), 5);
  assert.equal(umfangVon("frei"), 100000);
});

test("angeboten wird nur, was es noch gibt", () => {
  const namen = (n) => mengenFuer(n).map((m) => m.name);
  assert.deepEqual(namen(48), ["5", "10", "20", "Alle 48"]);
  assert.deepEqual(namen(10), ["5", "Alle 10"]);
  assert.equal(mengenFuer(3).length, 1);
  assert.deepEqual(mengenFuer(39, 6).map((m) => m.name), ["10", "20", "Alle 39"], "nichts, was schon beantwortet ist");
});

test("Fehler von gestern: alles Falsche des Vortags, heute schon Geübtes fällt heraus", () => {
  const zeit = new Date(2026, 11, 22, 12).getTime(), gestern = new Date(2026, 11, 21, 18).getTime(), vorgestern = gestern - 86400000;
  const karten = ["a", "b", "c", "d"].map((id) => ({ id, setId: "s" }));
  const r = (cardId, bewertung, z, mehr = {}) => ({ id: cardId + z, cardId, richtung: "td", bewertung, zeit: z, flag: "normal", modus: "abrufen", ...mehr });
  const liste = fehlerVonGestern([
    r("a", 1, gestern), r("a", 1, gestern + 60000),
    r("b", 1, gestern), r("b", 3, zeit - 60000, { flag: "practice", modus: "fragen" }),
    r("c", 1, vorgestern), r("d", 3, gestern), r("weg", 1, gestern),
  ], { zeit, karten });
  assert.deepEqual(liste.map((e) => e.cardId), ["a"]);
});
