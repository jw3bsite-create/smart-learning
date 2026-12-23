/*
 * Verpixeln von Kartenbildern (core/verpixeln.js, 01.12.2026): Das Original
 * bleibt, lässt sich zurückholen und gilt beim Aufräumen als gebraucht.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { originalZurueck, bildErsetzen, bilderDerKarte } from "../src/core/verpixeln.js";
import { verwaisteMedien } from "../src/core/media.js";

test("Original zurückholen und Bild ersetzen", () => {
  assert.deepEqual(originalZurueck({ termImage: "b3", termImageOriginal: "b1" }, "vorn"),
    { termImage: "b1", termImageOriginal: null });
  assert.equal(originalZurueck({ termImage: "b1" }, "vorn"), null);
  assert.deepEqual(bildErsetzen("hinten", null), { defImage: null, defImageOriginal: null });
});

test("das Original zählt als gebraucht und wird nicht weggeräumt", () => {
  const karte = { id: "k", termImage: "b2", termImageOriginal: "b1" };
  assert.deepEqual(bilderDerKarte(karte), ["b2", "b1"]);
  const weg = verwaisteMedien([karte], [], [{ id: "b1" }, { id: "b2" }, { id: "b9" }]);
  assert.deepEqual(weg.map((m) => m.id), ["b9"]);
});
