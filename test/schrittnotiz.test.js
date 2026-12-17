import { test } from "node:test";
import assert from "node:assert/strict";
import { notizSetzen, notizFuer, HOECHSTENS } from "../src/core/schrittnotiz.js";

test("Schrittnotiz: erst beim nächsten Erscheinen, leer entfernt", () => {
  let alle = notizSetzen({}, "k:td", { schritt: 1, text: " Vorzeichen ", zeit: 100 });
  assert.deepEqual(alle["k:td"], { schritt: 1, text: "Vorzeichen", zeit: 100 });
  assert.equal(notizFuer(alle, "k:td", 50), null, "nicht im selben Erscheinen");
  assert.equal(notizFuer(alle, "k:td", 200).text, "Vorzeichen");
  alle = notizSetzen(alle, "k:td", { schritt: 1, text: "  " });
  assert.equal(alle["k:td"], undefined);
});

test("Schrittnotiz: die ältesten fallen über der Grenze heraus", () => {
  let alle = {};
  for (let i = 0; i <= HOECHSTENS; i++) alle = notizSetzen(alle, "k" + i, { schritt: 0, text: "x", zeit: i });
  assert.equal(Object.keys(alle).length, HOECHSTENS);
  assert.equal(alle.k0, undefined);
});
