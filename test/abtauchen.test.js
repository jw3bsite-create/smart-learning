/* Das Abtauchen am Telefon (core/abtauchen.js): eine Fahrt, nie zwei Seiten zugleich, in Ruhe steht alles an seinem Platz. */
import test from "node:test";
import assert from "node:assert/strict";
import { ABSTAND, TAUCHLINIEN, TAUCHWASSER, bahnen, lage } from "../src/core/abtauchen.js";
import { GASSE } from "../src/core/ankerfeld.js";

const H = 844, orte = Array.from({ length: 201 }, (_, i) => i / 200);

test("oben wie unten steht in Ruhe alles dort, wo das Stilblatt es hinstellt", () => {
  const a = lage(0, H), b = lage(1, H);
  assert.deepEqual([Math.abs(a.welt.y), a.lot.y, a.nebel.deckt, Math.abs(a.oben.y), a.oben.deckt], [0, 0, 1, 0, 1]);
  assert.deepEqual([b.unten.y, b.unten.deckt, b.oben.deckt], [0, 1, 0]);
  assert.ok(H * 0.2 + b.lot.y <= -89, "der Anker ist noch zu sehen");
});

test("alte und neue Seite sind nie zugleich zu sehen, in der Mitte ist nur Wasser da", () => {
  let leer = 0;
  for (const o of orte) {
    const l = lage(o, H);
    assert.ok(!(l.oben.deckt > 0 && l.unten.deckt > 0), "beide bei " + o);
    if (!l.oben.deckt && !l.unten.deckt) leer += 1;
    assert.ok(Math.abs(l.unten.y - l.oben.y - ABSTAND * H) < 1e-6 && l.welt.y === l.oben.y, "liegen nicht im selben Wasser");
  }
  assert.ok(leer > 40);
});

test("der Anker fällt erst voraus und verschwindet dann nach oben", () => {
  const y = orte.map((o) => lage(o, H).lot.y), tief = y.indexOf(Math.max(...y));
  assert.ok(y[tief] > 20 && tief > 20 && tief < 100);
  assert.ok(y.slice(tief).every((v, i, l) => !i || v <= l[i - 1]));
});

test("die neue Seite liegt ganz auf dem Grund, und die Gasse um den Anker bleibt frei", () => {
  const grund = Number(TAUCHWASSER.match(/var\(--grund\) (\d+)%/)[1]) / 100 * 2;
  assert.ok(grund < ABSTAND, "unter der neuen Seite ist noch Wasser");
  for (const { x } of TAUCHLINIEN) assert.ok(Math.abs(x - 50) >= GASSE && x >= 2 && x <= 98, x + "");
});

test("umgelenkt beginnt die Bahn genau da, wo die Kamera ist, und rückwärts ist sie dieselbe", () => {
  const b = bahnen(0.37, 0, H), l = lage(0.37, H);
  assert.equal(b.welt[0].transform, `translateY(${l.welt.y.toFixed(2)}px)`);
  assert.deepEqual(bahnen(0, 1, H).lot, bahnen(1, 0, H).lot.reverse());
  assert.ok(!("opacity" in b.lot[0]) && !("transform" in b.nebel[0]));
});
