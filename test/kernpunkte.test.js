/*
 * Kernpunkt-Abgleich (M1, core/kernpunkte.js, 1.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { kernpunkte, ohneKernpunkte, vorbelegung, ohneLeicht, kernpunktDaten } from "../src/core/kernpunkte.js";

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

test("Leicht erst, wenn alle Punkte abgehakt sind; ohne Kernpunkte immer", () => {
  assert.equal(ohneLeicht(3, 0), "Erst wenn alle Punkte sitzen");
  assert.equal(ohneLeicht(3, 2), "Erst wenn alle Punkte sitzen");
  assert.equal(ohneLeicht(3, 3), null);
  assert.equal(ohneLeicht(0, 0), null, "Vokabeln: wie bisher");
});

test("gespeichert: Zahl, abgehakt, vorbelegt, gewählt", () => {
  assert.deepEqual(kernpunktDaten(3, 2, 1), { anzahl: 3, abgehakt: 2, vorbelegt: 2, gewaehlt: 1 });
  assert.equal(kernpunktDaten(0, 0, 3), null);
});

test("Mit Hinweis kein Leicht, auch ohne Kernpunkte", () => {
  assert.equal(ohneLeicht(0, 0, true), "Nicht mit Hinweis");
  assert.equal(ohneLeicht(3, 3, true), "Nicht mit Hinweis", "auch wenn alle Punkte sitzen");
  assert.equal(ohneLeicht(3, 0, true), "Nicht mit Hinweis", "der Grund, an dem sich nichts mehr ändert");
});
