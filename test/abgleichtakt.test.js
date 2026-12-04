/*
 * Wann der Abgleich von sich aus läuft (core/abgleichtakt.js, 4.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { sollAbgleichen, neuLadenNoetig, ZURUECK_NACH, TAKT } from "../src/core/abgleichtakt.js";

test("beim Zurückkehren: holen, wenn der letzte Abgleich lange genug her ist", () => {
  const jetzt = 10_000_000;
  assert.equal(sollAbgleichen({ anlass: "sichtbar", jetzt, zuletzt: jetzt - ZURUECK_NACH }), true);
  assert.equal(sollAbgleichen({ anlass: "sichtbar", jetzt, zuletzt: jetzt - 5000 }), false);
  assert.equal(sollAbgleichen({ anlass: "sichtbar", jetzt, zuletzt: 0 }), true);
});

test("im Takt: nur sichtbar und nur nach TAKT", () => {
  const jetzt = 10_000_000;
  assert.equal(sollAbgleichen({ anlass: "takt", jetzt, zuletzt: jetzt - TAKT }), true);
  assert.equal(sollAbgleichen({ anlass: "takt", jetzt, zuletzt: jetzt - TAKT + 1 }), false);
  assert.equal(sollAbgleichen({ anlass: "takt", jetzt, zuletzt: 0, sichtbar: false }), false);
  assert.equal(sollAbgleichen({ anlass: "anderes", jetzt, zuletzt: 0 }), false);
});

test("neu laden nur, wenn etwas kam", () => {
  assert.equal(neuLadenNoetig({ geholt: 0, bilder: 0 }), false);
  assert.equal(neuLadenNoetig({ geholt: 2, bilder: 0 }), true);
  assert.equal(neuLadenNoetig({ geholt: 0, bilder: 1 }), true);
  assert.equal(neuLadenNoetig(null), true);
});
