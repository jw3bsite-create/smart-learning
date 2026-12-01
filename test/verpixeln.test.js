/*
 * Verpixeln von Kartenbildern (core/verpixeln.js, 01.12.2026): Das Original
 * bleibt, lässt sich zurückholen und gilt beim Aufräumen als gebraucht.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { verpixeltSetzen, originalZurueck, bildErsetzen, bilderDerKarte, kloetzchen } from "../src/core/verpixeln.js";
import { verwaisteMedien } from "../src/core/media.js";

test("verpixeln behält das erste Original, auch beim zweiten Mal", () => {
  const karte = { id: "k", termImage: "b1", defImage: null };
  const a = verpixeltSetzen(karte, "vorn", "b2");
  assert.deepEqual(a, { termImage: "b2", termImageOriginal: "b1" });
  const zweimal = verpixeltSetzen({ ...karte, ...a }, "vorn", "b3");
  assert.deepEqual(zweimal, { termImage: "b3", termImageOriginal: "b1" });
  assert.deepEqual(verpixeltSetzen({ defImage: "d1" }, "hinten", "d2"), { defImage: "d2", defImageOriginal: "d1" });
});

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

test("Klötzchen wachsen mit dem Bild", () => {
  assert.ok(kloetzchen(1400, 900) > kloetzchen(400, 300));
  assert.ok(kloetzchen(1400, 900, "grob") > kloetzchen(1400, 900, "fein"));
  assert.ok(kloetzchen(10, 10) >= 4);
});
