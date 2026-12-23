import test from "node:test";
import assert from "node:assert/strict";
import { ecken, gehtZu, zugAuf, zugFolgt } from "../src/core/zuziehen.js";

/** Ein Finger, der alle 16 ms um `je` Punkte weitergeht. */
function ziehen(je, schritte, quer = 0) {
  const z = zugAuf(100, 200, 0);
  let was = "wartet";
  for (let i = 1; i <= schritte && was !== "nein"; i += 1) was = zugFolgt(z, 100 + quer * i, 200 + je * i, i * 16);
  return { z, was, zeit: schritte * 16 };
}

test("Ein Zug beginnt nach acht Punkten und springt dabei nicht", () => {
  assert.equal(ziehen(1, 7).was, "wartet");
  const { z, was } = ziehen(1, 9);
  assert.deepEqual([was, z.weg], ["zieht", 1]);
});

test("Nach oben oder zur Seite ist es keiner", () => {
  assert.equal(ziehen(-2, 4).was, "nein");
  assert.equal(ziehen(1, 9, 3).was, "nein");
  assert.equal(ziehen(3, 5, 1).was, "zieht", "etwas schräg geht");
});

test("Zu geht es ab 90 Punkten oder mit Schwung", () => {
  const langsam = ziehen(2, 48);                 // 88 Punkte, 0,125 je ms
  assert.equal(gehtZu(langsam.z, langsam.zeit), false);
  const weiter = ziehen(2, 52);
  assert.equal(gehtZu(weiter.z, weiter.zeit), true);
  const schnell = ziehen(16, 4);
  assert.ok(schnell.z.weg < 90);
  assert.equal(gehtZu(schnell.z, schnell.zeit), true);
  assert.equal(gehtZu(schnell.z, schnell.zeit + 200), false, "innegehalten: kein Schwung mehr");
});

test("Derselbe Schubs gilt auch bei halb so vielen Meldungen (Stromsparmodus)", () => {
  const z = zugAuf(100, 200, 0);
  zugFolgt(z, 100, 232, 33); zugFolgt(z, 100, 264, 66);
  assert.ok(z.weg < 90);
  assert.equal(gehtZu(z, 70), true);
});

test("Wer mit Schwung wieder hochgeht, meint es nicht", () => {
  const { z, zeit } = ziehen(4, 50);
  for (let i = 1; i <= 4; i += 1) zugFolgt(z, 100, 400 - 18 * i, zeit + 16 * i);
  assert.ok(z.weg > 90);
  assert.equal(gehtZu(z, zeit + 64), false);
});

test("Die Ecken werden mit dem Weg rund, höchstens 36", () => {
  assert.deepEqual([0, 20, 72, 300].map(ecken), [0, 10, 36, 36]);
});
