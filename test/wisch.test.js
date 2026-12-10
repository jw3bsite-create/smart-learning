import { test } from "node:test";
import assert from "node:assert/strict";
import { wischAchse, wischTempo, wischRichtung } from "../src/core/wisch.js";

test("kleine Bewegung ist noch offen, schräge zählt als waagrecht", () => {
  assert.equal(wischAchse(5, 4), null);
  assert.equal(wischAchse(10, 2), true);
  assert.equal(wischAchse(-10, 11), true);   // Daumen wischt im Bogen
  assert.equal(wischAchse(4, 12), false);    // klar nach unten: blättern
});

test("weit genug zählt, auch langsam", () => {
  assert.equal(wischRichtung(90, 0, 80), 1);
  assert.equal(wischRichtung(-90, 0, 80), -1);
  assert.equal(wischRichtung(50, 0.1, 80), 0);
});

test("schnelles Schnippen zählt auch kurz, aber nicht winzig", () => {
  assert.equal(wischRichtung(40, 0.8, 80), 1);
  assert.equal(wischRichtung(-40, -0.8, 80), -1);
  assert.equal(wischRichtung(12, 1.5, 80), 0);
});

test("zurückschnippen bricht ab", () => {
  assert.equal(wischRichtung(90, -0.6, 80), 0);
  assert.equal(wischRichtung(0, 0, 80), 0);
});

test("Tempo aus den letzten Augenblicken", () => {
  /* Erst lange gehalten, dann schnell: es zählt das Ende. */
  const proben = [{ x: 0, t: 0 }, { x: 2, t: 600 }, { x: 30, t: 630 }, { x: 62, t: 660 }];
  assert.ok(wischTempo(proben, 660) > 0.8);
  /* Ruht der Finger vor dem Loslassen, ist das Tempo weg. */
  assert.equal(wischTempo([{ x: 0, t: 0 }, { x: 60, t: 50 }, { x: 60, t: 400 }], 400), 0);
});

test("nach oben gibt es nur mit hoch: true", () => {
  assert.equal(wischAchse(2, -20), false);
  assert.equal(wischAchse(2, -20, undefined, { hoch: true }), "hoch");
  assert.equal(wischAchse(2, 20, undefined, { hoch: true }), false);   // nach unten blättert
  assert.equal(wischAchse(20, -10, undefined, { hoch: true }), true);  // eher seitlich
});
