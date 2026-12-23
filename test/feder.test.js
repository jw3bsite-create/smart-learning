import test from "node:test";
import assert from "node:assert/strict";
import { FEDER, feder, federlauf, federrest, gummi, kurve } from "../src/core/feder.js";

const nah = (a, b, um = 0.01) => assert.ok(Math.abs(a - b) <= um, a + " statt " + b);

test("Eine Feder beginnt, wo und so schnell, wie losgelassen wurde, und endet am Ziel", () => {
  for (const art of Object.values(FEDER)) {
    const f = feder(120, 0, 0.9, art);
    nah(f(0).ort, 120); nah(f(0).tempo, 0.9);
    nah((f(1.001).ort - f(1).ort) / 0.001, f(1).tempo, 0.001);
    nah(f(3000).ort, 0); nah(f(3000).tempo, 0);
  }
});

test("Ohne Schwung kommt nichts übers Ziel, mit Schwung nach oben schwingt das Blatt eine Spur über", () => {
  assert.ok(federlauf(200, 0).orte.every((o) => o >= 0));
  const tiefste = Math.min(...federlauf(150, 0, -1.4, FEDER.schwingt).orte);
  assert.ok(tiefste < -2 && tiefste > -40, String(tiefste));
});

test("Hinaus geht es stetig, je schneller der Finger, desto eher, und nie langsamer als nötig", () => {
  const ruhig = federlauf(320, 700, 0, FEDER.zu, { hinaus: true }), schnell = federlauf(320, 700, 2, FEDER.zu, { hinaus: true });
  for (const l of [ruhig, schnell]) {
    assert.ok(l.orte.every((o, i) => !i || o >= l.orte[i - 1]));
    assert.equal(l.orte.at(-1), 700);
  }
  assert.ok(schnell.dauer < ruhig.dauer && ruhig.dauer < 420, schnell.dauer + ", " + ruhig.dauer);
});

test("Der Rest eines Wegs fällt von eins auf null", () => {
  const r = federrest(FEDER.landen, 30);
  assert.deepEqual([r[0], r.at(-1), r.length], [1, 0, 30]);
  assert.ok(r.every((w, i) => !i || w <= r[i - 1]));
});

test("Der Rand gibt immer weniger nach", () => {
  assert.equal(gummi(-5, 600), 0);
  assert.ok(gummi(100, 600) > gummi(50, 600) && gummi(100, 600) < 2 * gummi(50, 600) && gummi(5000, 600) < 600);
});

test("Eine Kurve lässt sich umkehren", () => {
  const k = kurve(0.3, 0, 0.1, 1);
  nah(k.bei(0), 0); nah(k.bei(1), 1);
  for (const t of [0.1, 0.35, 0.6, 0.9]) nah(k.zurueck(k.bei(t)), t, 0.002);
});
