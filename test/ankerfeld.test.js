/* Das Wasser neben dem ersten Start (core/ankerfeld.js): freie Gasse, ein Pendel, und es kommt zur Ruhe. */
import test from "node:test";
import assert from "node:assert/strict";
import { GASSE, LINIEN, TIERE, WASSER_HOCH, ruck, ruht, steht, stufeVon, treibt, weiter, zielVon } from "../src/core/ankerfeld.js";

const BILD = 1 / 60;
/** Läuft bis zur Ruhe und gibt jedes Bild zurück. */
function lauf(z, ziel, bild = BILD) {
  const bilder = [z];
  while (!ruht(z, ziel) && bilder.length < 60 / bild) { z = weiter(z, ziel, bild); bilder.push(z); }
  return bilder;
}

test("um den Anker bleibt die Gasse frei, daneben enden die Linien über ihm, keine wird am Rand abgeschnitten", () => {
  for (const { x } of LINIEN) {
    assert.ok(Math.abs(x - 50) >= GASSE, x + " hängt in der Gasse");
    assert.ok(x >= 2 && x <= 98, x + " klebt am Rand");
  }
  const links = LINIEN.filter((l) => l.x < 50).at(-1), rechts = LINIEN.find((l) => l.x > 50);
  for (const l of [links, rechts]) assert.ok(l.laenge < zielVon(0).y, "endet nicht über dem Anker");
  assert.ok(LINIEN.some((l) => l.fern) && LINIEN.some((l) => !l.fern));
});

test("jede Stufe liegt tiefer und zeigt ihr Tier ganz, das Wasser reicht bis unten", () => {
  const stufen = ["willkommen", "abi", "faecher", "karten", "gesunken"].map(stufeVon);
  assert.deepEqual(stufen, [0, 1, 2, 3, 4]);
  assert.equal(stufeVon("probe"), stufeVon("karten"), "während der Karte wartet es");
  assert.deepEqual(TIERE.map((t) => t.art), ["fischlein", "schwarm", "qualle", "kalmar", "angler"]);
  for (const i of stufen) {
    const oben = TIERE[i].oben - zielVon(i).k;
    assert.ok(oben > 0.5 && oben < 0.8, TIERE[i].art + " bei " + oben);
    assert.ok(treibt(i, i));
  }
  assert.ok(zielVon(4).k * 0.95 + 1 <= WASSER_HOCH);
});

test("er ruckt erst nach oben, sinkt dann und schwingt klein aus; Schnur und Anker bleiben beisammen", () => {
  for (let s = 1; s < 5; s += 1) {
    const ziel = zielVon(s), bilder = lauf(ruck(steht(zielVon(s - 1))), ziel);
    assert.ok(bilder[6].y < bilder[0].y, "kein Ruck nach oben");
    const neigung = Math.max(...bilder.map((b) => Math.abs(b.w)));
    assert.ok(neigung > 0.6 && neigung < 1.3, "neigt sich um " + neigung);
    assert.ok(Math.max(...bilder.map((b) => Math.abs(b.a - b.w))) < 0.75, "der Anker wackelt für sich");
    assert.ok(ruht(bilder.at(-1), ziel) && bilder.length * BILD < 7, "kommt nicht zur Ruhe");
  }
});

test("zurück ohne Pendeln, und schnelles Weiterklicken schaukelt nichts auf und springt nicht", () => {
  for (const b of lauf(steht(zielVon(3)), zielVon(2))) assert.ok(b.w === 0 && b.a === 0);
  let z = steht(zielVon(0));
  for (let i = 0; i < 40; i += 1) {
    const s = [1, 2, 3, 4, 3, 2][i % 6];
    if (s > [2, 1, 2, 3, 4, 3][i % 6]) z = ruck(z);
    for (let n = 0; n < 5; n += 1) {
      const neu = weiter(z, zielVon(s), BILD);
      assert.ok(Math.abs(neu.k - z.k) < 0.09 && Math.abs(neu.y - z.y) < 0.02 && Math.abs(neu.w) < 2.2, "springt");
      z = neu;
    }
  }
});

test("nach „Loslegen“ ist der Anker aus dem Bild, bevor das Wasser vergeht", () => {
  let z = steht(zielVon(0));
  for (let t = 0; t < 0.25; t += BILD) z = weiter(z, zielVon(0, true), BILD);
  assert.ok(z.y > 1, "hängt noch bei " + z.y);
});

test("bei 30 und 120 Bildern je Sekunde kommt es an derselben Stelle vorbei", () => {
  const nach = (bild) => { let z = ruck(steht(zielVon(0))); for (let t = 0; t < 1 / bild; t += 1) z = weiter(z, zielVon(1), bild); return z; };
  const a = nach(1 / 30), b = nach(1 / 120);
  for (const k of ["y", "k", "w", "a"]) assert.ok(Math.abs(a[k] - b[k]) < 0.01, k);
});
