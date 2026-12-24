/* Die Form der Markierung auf der unteren Leiste (core/leistenform.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { KREIS, ankerMitte, gleitetNur, hals, kapsel, leistenForm, leistenMasse, platzVon, reiterBei } from "../src/core/leistenform.js";

/* Drehsinn der Endpunkte eines Pfads: positiv heißt im Uhrzeigersinn (y nach unten). */
function drehsinn(pfad) {
  let x = 0, y = 0;
  const punkte = [];
  for (const [, art, rest] of pfad.matchAll(/([MHVLCA])([^MHVLCAZ]*)/g)) {
    const z = rest.trim().split(/\s+/).map(Number);
    if (art === "H") x = z[0]; else if (art === "V") y = z[0]; else [x, y] = z.slice(-2);
    punkte.push([x, y]);
  }
  return punkte.reduce((summe, p, i) => { const q = punkte[(i + 1) % punkte.length]; return summe + p[0] * q[1] - q[0] * p[1]; }, 0);
}
const MASSE = [leistenMasse(332), leistenMasse(362), leistenMasse(420), leistenMasse(84, true)];
const jede = (m, tun) => { for (let x = platzVon(0, m); x <= platzVon(4, m); x += 0.5) tun(leistenForm(x, m), x); };

test("auf jedem Platz außer dem Anker steht die ganze Kapsel, und der Anker bleibt für sich", () => {
  for (const m of MASSE) for (const i of [0, 1, 3, 4]) {
    const f = leistenForm(platzVon(i, m), m);
    assert.equal(f.mint, 0); assert.equal(f.ruhe, 0);
    assert.equal(f.umriss, kapsel(...f.mitte, m.b, m.h));
  }
});

test("über dem Anker ist sie genau sein Kreis, ganz in seiner Farbe", () => {
  for (const m of MASSE) {
    const f = leistenForm(platzVon(2, m), m);
    assert.equal(f.mint, 1); assert.equal(f.ruhe, 1);
    assert.deepEqual(f.mitte.map((x) => +x.toFixed(4)), ankerMitte(m).map((x) => +x.toFixed(4)));
    assert.equal(f.umriss, kapsel(...ankerMitte(m), KREIS * 2, KREIS * 2));
  }
});

test("sobald ein Hals da ist, haben beide dieselbe Farbe", () => {
  for (const m of MASSE) {
    let gesehen = 0;
    jede(m, (f) => { if (f.umriss.split("M").length > 2) { gesehen += 1; assert.ok(f.ruhe > 0.999, "Hals bei ruhe " + f.ruhe); } });
    assert.ok(gesehen > 20, "der Hals kommt vor");
  }
});

test("Kapsel und Hals drehen gleich herum, sonst bliebe ein Loch", () => {
  assert.ok(drehsinn(kapsel(50, 30, 70, 58)) > 0);
  for (const [dx, dy] of [[52, 8], [-52, 8], [0, 52], [0, -52], [30, -10], [-20, 10]])
    assert.ok(drehsinn(hals([100, 100], 29, [100 + dx, 100 + dy], 18)) > 0, dx + "/" + dy);
});

test("Farbe und Ort gehen ohne Sprung über, und nirgends entsteht eine unbrauchbare Zahl", () => {
  for (const m of MASSE) {
    let vorher = null;
    jede(m, (f) => {
      assert.ok(!/NaN|Infinity/.test(f.umriss));
      if (vorher) {
        assert.ok(Math.abs(f.mint - vorher.mint) < 0.06, "Farbe springt um " + Math.abs(f.mint - vorher.mint));
        assert.ok(Math.hypot(f.mitte[0] - vorher.mitte[0], f.mitte[1] - vorher.mitte[1]) < 1.2, "Ort springt");
      }
      vorher = f;
    });
  }
});

test("fern vom Anker sitzt sie genau an der Stelle, die der Finger nennt", () => {
  const m = leistenMasse(362);
  for (const x of [platzVon(0, m), platzVon(0, m) + 31, platzVon(1, m) + 5, platzVon(4, m) - 12]) assert.equal(leistenForm(x, m, { tempo: 9, gezogen: true }).mitte[0].toFixed(6), x.toFixed(6));
});

test("der nächste Reiter, und wann sie nur gleitet", () => {
  const m = leistenMasse(362);
  assert.equal(reiterBei(platzVon(3, m) + 20, m), 3); assert.equal(reiterBei(-50, m), 0); assert.equal(reiterBei(900, m), 4);
  assert.equal(gleitetNur(platzVon(0, m), platzVon(1, m), m), true);
  assert.equal(gleitetNur(platzVon(4, m), platzVon(3, m), m), true);
  assert.equal(gleitetNur(platzVon(1, m), platzVon(3, m), m), false, "über den Anker hinweg");
  assert.equal(gleitetNur(platzVon(1, m), platzVon(2, m), m), false);
});

test("„Fortsetzen“ schrumpft beim Runterrollen, nicht beim Zittern oder Nachfedern", async () => {
  const { schrumpfStand } = await import("../src/core/leistenform.js");
  const lauf = (...ys) => { let s = { klein: false, wende: 0 }; return ys.map((y) => (s = schrumpfStand(s, y, 1000)).klein); };
  assert.deepEqual(lauf(20, 50, 80), [false, true, true]);
  assert.deepEqual(lauf(100, 90, 110, 80, 100), [true, true, true, true, true], "kleines Hin und Her");
  assert.deepEqual(lauf(500, 460), [true, false]);
  /* Am Ende federt das iPhone über 1000 hinaus und zurück. */
  assert.deepEqual(lauf(1000, 1090, 1040, 1000), [true, true, true, true]);
  /* Oben ist es immer ganz, auch beim Federn über den Rand. */
  assert.deepEqual(lauf(300, -60, 0), [true, false, false]);
});
