/* Der Countdown bis zum ersten Prüfungstag (core/abitur.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { abiDatum, abiInForm, abiJahre, abiRest, abiTage, abiTermin } from "../src/core/abitur.js";
import { stellenImGeraet, stellenVergleich } from "../src/core/stellen.js";
import { istPersoenlicherMerker } from "../src/core/konto.js";

const am = (j, m, t, h = 12) => new Date(j, m - 1, t, h).getTime();

test("bekannte Termine genau, spätere mit „etwa“, ein eigener Tag geht vor", () => {
  assert.deepEqual(abiTermin({ jahr: 2027 }), { tag: "2027-04-16", etwa: false });
  assert.deepEqual(abiTermin({ jahr: 2028 }), { tag: "2028-04-25", etwa: false });
  assert.deepEqual(abiTermin({ jahr: 2029 }), { tag: "2029-04-20", etwa: true });
  assert.deepEqual(abiTermin({ jahr: 2029, tag: "2029-05-02" }), { tag: "2029-05-02", etwa: false });
  assert.equal(abiTermin({ jahr: null }), null);
  assert.equal(abiDatum({ jahr: 2028 }), "25. April 2028");
  assert.equal(abiDatum({ jahr: 2030 }), "etwa April 2030");
});

test("gezählt werden Kalendertage, zu jeder Uhrzeit und über die Zeitumstellung gleich", () => {
  const abi = { jahr: 2028 };
  assert.equal(abiTage(abi, am(2026, 12, 23)), 489);
  assert.equal(abiTage(abi, am(2026, 12, 23, 1)), 489, "nachts um eins ist schon der neue Tag");
  assert.equal(abiTage(abi, am(2026, 12, 23, 23)), 489);
  assert.equal(abiTage({ jahr: 2027 }, am(2027, 3, 27)), 20, "die Uhr wird am 28. März umgestellt");
  assert.equal(abiRest(abi, am(2026, 12, 23)), "noch 489 Tage");
  assert.equal(abiRest(abi, am(2028, 4, 24)), "noch 1 Tag");
  assert.equal(abiRest(abi, am(2028, 4, 25)), "heute");
  assert.equal(abiRest(abi, am(2028, 4, 26)), "", "danach steht nichts mehr da");
  assert.equal(abiRest({ jahr: 2029 }, am(2029, 4, 10)), "noch etwa 10 Tage");
  assert.equal(abiRest(null), "");
});

test("zur Wahl stehen vier Jahrgänge, deren Prüfungen noch kommen", () => {
  assert.deepEqual(abiJahre(am(2026, 12, 23)), [2027, 2028, 2029, 2030]);
  assert.deepEqual(abiJahre(am(2027, 4, 16)), [2027, 2028, 2029, 2030]);
  assert.deepEqual(abiJahre(am(2027, 4, 17)), [2028, 2029, 2030, 2031]);
});

test("Fremdes kommt in Form, ein eigener Tag bestimmt das Jahr", () => {
  assert.deepEqual(abiInForm({ jahr: 2027, tag: "2028-05-02", zeit: 5, x: 1 }), { jahr: 2028, tag: "2028-05-02", zeit: 5 });
  assert.deepEqual(abiInForm({ jahr: "2028", tag: "2028-02-31" }), { jahr: null, tag: null, zeit: 0 });
  assert.equal(abiInForm("kaputt"), null);
});

test("die Antwort geht mit dem Abgleich: Die jüngere gilt, übersprungen auch", () => {
  const lager = { "kk:abitur": { jahr: 2027, tag: null, zeit: 100 } };
  const da = stellenImGeraet(Object.keys(lager), (s) => lager[s]);
  assert.deepEqual(stellenVergleich(da, []).fehlen, [{ id: "abitur", inhalt: lager["kk:abitur"], zeit: 100 }]);
  const neuer = { jahr: null, tag: null, zeit: 200 };
  assert.deepEqual(stellenVergleich(da, [{ id: "abitur", inhalt: neuer, zeit: 200, updatedAt: 200 }]).setzen, [{ id: "abitur", inhalt: neuer }]);
  assert.deepEqual(stellenVergleich(da, [{ id: "abitur", inhalt: neuer, zeit: 50, updatedAt: 50 }]).setzen, []);
  assert.ok(istPersoenlicherMerker("kk:abitur"), "ein anderes Konto fragt neu");
});
