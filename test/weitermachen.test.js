import { test } from "node:test";
import assert from "node:assert/strict";
import { offeneKarteikarten, LETZTE_KARTEIKARTEN } from "../src/core/weitermachen.js";

const speicher = (o) => (k) => (k in o ? JSON.stringify(o[k]) : null);
const stand = (stelle, n, lerntag = "2026-12-10") =>
  ({ stelle, lerntag, wv: { folge: Array.from({ length: n }, (_, i) => ({ id: "k" + i })) } });

test("offener Stapel mit Stelle", () => {
  const r = offeneKarteikarten(speicher({ [LETZTE_KARTEIKARTEN]: { setId: "s1", zeit: 5 },
    "kk:karteikarten:s1": stand(7, 20) }), "2026-12-10");
  assert.deepEqual(r, { setId: "s1", stelle: 7, gesamt: 20, zeit: 5,
    ids: Array.from({ length: 20 }, (_, i) => "k" + i), start: 7 });
});

test("nichts bei verfallenem, fertigem oder fehlendem Stand", () => {
  const l = { [LETZTE_KARTEIKARTEN]: { setId: "s1", zeit: 5 } };
  assert.equal(offeneKarteikarten(speicher(l), "2026-12-10"), null);
  assert.equal(offeneKarteikarten(speicher({ ...l, "kk:karteikarten:s1": stand(3, 20, "2026-12-09") }), "2026-12-10"), null);
  assert.equal(offeneKarteikarten(speicher({ ...l, "kk:karteikarten:s1": stand(20, 20) }), "2026-12-10"), null);
  assert.equal(offeneKarteikarten(speicher({}), "2026-12-10"), null);
  assert.equal(offeneKarteikarten(() => "{kaputt", "2026-12-10"), null);
});
