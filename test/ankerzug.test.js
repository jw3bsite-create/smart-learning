/* Wie Anker und Wort der Maus nachgeben (core/ankerzug.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { GRAD, GRAD_FEST, neuerZug, zugLage, zugLauf, zugStoss, zugZiel } from "../src/core/ankerzug.js";

const BILD = 1 / 60;
const knopf = (x, y = 0) => ({ x, y, breite: 248, hoehe: 54 });
/** Lässt `bilder` Bilder laufen und schreibt jede Lage mit. */
const laufen = (z, bilder, je) => Array.from({ length: bilder }, (_, i) => { je?.(i); zugLauf(z, BILD); return zugLage(z); });
const weitester = (lagen, was) => Math.max(...lagen.map((l) => Math.abs(was(l))));

test("ab 24 Punkten Abstand zieht es, darüber ruht alles", () => {
  const z = neuerZug();
  zugZiel(z, knopf(124 + 24)); assert.equal(zugLauf(z, BILD), true);
  zugZiel(z, knopf(124 + 12)); assert.equal(zugLauf(z, BILD), false);
});

test("das Wort geht voran, der Anker kommt später und weniger weit", () => {
  const z = neuerZug(); zugZiel(z, knopf(124, 27));
  const l = laufen(z, 120);
  assert.ok(l[5].wort[0] / 2.5 > l[5].anker[0] / 1.7 + 0.1, "der Anker ist gleich schnell");
  assert.deepEqual(l.at(-1).wort, [2.5, 2]); assert.deepEqual(l.at(-1).anker, [1.7, 1.4]);
  assert.ok(weitester(l, (x) => x.wort[0]) < 2.6 && weitester(l, (x) => x.grad) <= 2.3);
  assert.equal(zugLauf(z, BILD), true, "es ruht nicht");
});

test("beim Hin- und Herfahren zappelt der Anker nicht", () => {
  const z = neuerZug();
  const l = laufen(z, 300, (i) => zugZiel(z, knopf(100 * Math.sin(i / 8)), 12 * Math.cos(i / 8)));
  assert.ok(weitester(l, (x) => x.grad) < 3, "bis " + weitester(l, (x) => x.grad));
});

test("gedrückt schwingt der Anker, das Wort weicht ihm nach rechts mehr aus als nach links", () => {
  const z = neuerZug(); z.fest = true; zugStoss(z, -27, true); zugZiel(z, knopf(0));
  const l = laufen(z, 27);
  assert.ok(weitester(l, (x) => x.grad) > 2.5 && weitester(l, (x) => x.grad) <= GRAD_FEST);
  assert.ok(Math.max(...l.map((x) => x.wort[0])) > 0.8);
  const links = neuerZug(); links.fest = true; zugStoss(links, 27); const m = laufen(links, 27);
  assert.ok(Math.abs(Math.min(...m.map((x) => x.wort[0]))) < 1);
});

test("heftig gerüttelt bleibt er in seinen Grenzen, und das Loslassen springt nicht", () => {
  const z = neuerZug(); z.fest = true; zugStoss(z, -27);
  const l = laufen(z, 60, (i) => zugZiel(z, knopf(i % 20 < 10 ? 124 : -124), i % 20 < 10 ? 60 : -60));
  assert.ok(weitester(l, (x) => x.grad) <= GRAD_FEST + 1e-9);
  const davor = zugLage(z); z.fest = false; zugZiel(z, null); zugLauf(z, BILD); const danach = zugLage(z);
  assert.ok(Math.abs(davor.grad - danach.grad) < 1 && Math.abs(davor.wort[0] - danach.wort[0]) < 0.6, JSON.stringify([davor, danach]));
});

test("nach dem Klick pendelt er klein aus und ruht dann ganz", () => {
  const z = neuerZug(); zugStoss(z, -24);
  const l = laufen(z, 400);
  assert.ok(weitester(l, (x) => x.grad) > 1.5 && weitester(l, (x) => x.grad) <= GRAD);
  assert.equal(zugLauf(z, BILD), true); assert.deepEqual(zugLage(z), { grad: 0, wort: [0, 0], anker: [0, 0] });
});

test("der Blitz pendelt nie, gibt der Maus aber nach", () => {
  const z = neuerZug(false); zugStoss(z, -24); z.fest = true; zugZiel(z, knopf(124), 50);
  const l = laufen(z, 60);
  assert.equal(weitester(l, (x) => x.grad), 0); assert.ok(l.at(-1).wort[0] > 2);
});
