/* Die Lerntage als Strichliste (core/strichliste.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { strichliste } from "../src/core/strichliste.js";

const anzahl = (d) => (d.match(/M/g) || []).length;
const striche = (l) => anzahl(l.da) + anzahl(l.kreuz) + (l.letzter ? 1 : 0);

test("je Tag ein Strich, der fünfte quer, der Rest des Bündels blass", () => {
  assert.deepEqual([striche(strichliste(0)), anzahl(strichliste(0).offen)], [0, 4]);
  assert.deepEqual([striche(strichliste(3)), anzahl(strichliste(3).offen)], [3, 1]);
  const vier = strichliste(4), fuenf = strichliste(5);
  assert.deepEqual([striche(vier), anzahl(vier.offen), vier.letzter.quer], [4, 0, false]);
  assert.deepEqual([striche(fuenf), anzahl(fuenf.offen), fuenf.letzter.quer], [5, 0, true]);
  assert.equal(striche(strichliste(12)), 12);
  assert.equal(anzahl(strichliste(12).offen), 2);
});

test("zu sehen sind die vier jüngsten Bündel; die Striche wackeln nicht", () => {
  assert.deepEqual([striche(strichliste(20)), strichliste(20).mehr], [20, false]);
  const l = strichliste(23);
  assert.deepEqual([striche(l), anzahl(l.offen), l.mehr], [18, 1, true]);
  assert.equal(strichliste(400).breite, strichliste(20).breite);
  assert.ok(strichliste(11).da.startsWith(strichliste(9).da), "ein neuer Tag verschiebt die alten nicht");
  assert.equal(striche(strichliste(undefined)), 0);
});
