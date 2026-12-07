/*
 * Kernpunkt-Abgleich (M1, core/kernpunkte.js, 1.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { kernpunkte, ohneKernpunkte, vorbelegung, leichtErlaubt, kernpunktDaten } from "../src/core/kernpunkte.js";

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

test("Leicht nur mit Stichworten, und nur bei Karten mit Kernpunkten eingeschränkt", () => {
  assert.equal(leichtErlaubt(3, true), false);
  assert.equal(leichtErlaubt(3, false), true);
  assert.equal(leichtErlaubt(0, true), true, "Vokabeln: wie bisher");
});

test("gespeichert: Zahl, abgehakt, vorbelegt, gewählt", () => {
  assert.deepEqual(kernpunktDaten(3, 2, 1), { anzahl: 3, abgehakt: 2, vorbelegt: 2, gewaehlt: 1 });
  assert.equal(kernpunktDaten(0, 0, 3), null);
});

test("Mit Hinweis kein Leicht, auch ohne Kernpunkte", () => {
  assert.equal(leichtErlaubt(0, false, true), false);
  assert.equal(leichtErlaubt(0, false, false), true);
});
