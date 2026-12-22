import test from "node:test";
import assert from "node:assert/strict";
import { abwehren, hoechstens, meteorBeginnen, sinken, LEBEN } from "../src/core/meteor.js";

const karten = ["eins", "zwei", "drei", "vier"].map((w) => ({ karte: { id: w }, richtung: "td", frage: w + "?", antwort: w }));
const wurf = (vergeben) => karten.find((k) => !vergeben.has(k.karte.id)) || null;
const laufen = (stand, ms, ab = 0) => {
  const gefallen = [];
  for (let t = 0; t < ms; t += 50) { const r = sinken(stand, { dt: 50, jetzt: ab + t, wurf }); stand = r.stand; gefallen.push(...r.gefallen); }
  return { stand, gefallen };
};

test("Meteor: am Anfang sinkt genau einer, drei Aufschläge beenden das Spiel", () => {
  assert.equal(laufen(meteorBeginnen(), 4000).stand.brocken.length, 1);
  const { stand, gefallen } = laufen(meteorBeginnen(), 60000);
  assert.equal(stand.aus, true);
  assert.equal(gefallen.length, LEBEN);
  assert.equal(sinken(stand, { dt: 50, jetzt: 1e6, wurf }).stand, stand);
});

test("Meteor: ein Treffer bringt mehr Punkte, je höher der Begriff noch hängt", () => {
  const frueh = laufen(meteorBeginnen(), 500).stand, spaet = laufen(meteorBeginnen(), 6000).stand;
  const a = abwehren(frueh, "eins"), b = abwehren(spaet, "eins");
  assert.ok(a.gewinn > b.gewinn);
  assert.equal(a.stand.brocken.length, 0);
  assert.equal(a.stand.treffer, 1);
});

test("Meteor: daneben kostet fünf Punkte, nie unter null", () => {
  const s = { ...laufen(meteorBeginnen(), 500).stand, punkte: 7 };
  const r = abwehren(s, "ganz etwas anderes");
  assert.equal(r.getroffen, null);
  assert.equal(r.stand.punkte, 2);
  assert.equal(abwehren(r.stand, "xyz").stand.punkte, 0);
});

test("Meteor: alle fünf Treffer eine Stufe, höchstens drei zugleich in zwei Spuren", () => {
  let s = { ...laufen(meteorBeginnen(), 200).stand, treffer: 4 };
  s = abwehren(s, "eins").stand;
  assert.equal(s.stufe, 2);
  assert.deepEqual([1, 2, 3, 5, 6, 20].map(hoechstens), [1, 1, 2, 2, 3, 3]);
  const viele = laufen({ ...meteorBeginnen(), stufe: 6, leben: 99 }, 2300).stand;
  assert.ok(viele.brocken.length >= 2);
  assert.notEqual(viele.brocken[0].spur, viele.brocken[1].spur);
});
