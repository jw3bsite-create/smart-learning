/* Die Lerntage als Strichliste (core/strichliste.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { haengend, strichliste } from "../src/core/strichliste.js";
import { aussehenAus, aussehenInForm } from "../src/core/aussehen.js";
import { einstellungenInForm } from "../src/core/form.js";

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

test("hängend: je Tag ein Strich an der Leine, der fünfte quer, nichts auf Vorrat", () => {
  const h = haengend(12, true);
  assert.deepEqual([anzahl(h.da) + 1, h.letzter.da, h.letzter.quer, h.mehr], [12, true, false, false]);
  assert.equal(haengend(5, true).letzter.quer, true);
  assert.equal(haengend(1, true).da, "");
});

test("hängend: fehlt heute noch, hängt der heutige Strich blass an der nächsten Stelle", () => {
  const offen = haengend(3, false), fertig = haengend(4, true);
  assert.equal(offen.letzter.da, false);
  assert.equal(offen.letzter.d, fertig.letzter.d);
  assert.equal(offen.da, fertig.da);
  assert.deepEqual([haengend(0, false).letzter.da, haengend(0, false).da], [false, ""]);
  assert.equal(haengend(4, false).letzter.quer, true);
});

test("hängend: zu sehen sind die vier jüngsten Bündel, die Liste wächst nicht weiter", () => {
  assert.equal(haengend(20, true).mehr, false);
  const l = haengend(23, true);
  assert.deepEqual([anzahl(l.da) + 1, l.mehr], [18, true]);
  assert.equal(haengend(20, false).mehr, true);
  assert.equal(haengend(123, true).breite, haengend(23, true).breite);
  assert.ok(haengend(120, true).breite <= 300, "passt auch bei 360 Punkten");
});

test("die Wahl „hängend“ kommt durch Sicherung und Abgleich, Fremdes fällt auf die Striche zurück", () => {
  assert.equal(einstellungenInForm({ lerntage: "haengend" }).lerntage, "haengend");
  assert.equal(aussehenInForm({ lerntage: "haengend" }).lerntage, "haengend");
  assert.equal(aussehenAus({ lerntage: "wellen" }).lerntage, "striche");
  assert.equal(aussehenAus({}).lerntage, "striche");
});

test("Hängend: Die Linie läuft senkrecht in den Ring und ragt nicht in sein Loch, auch am queren Strich", () => {
  for (const [tage, heute] of [[1, true], [3, true], [4, false], [5, true], [12, true]]) {
    const { d, y, x } = haengend(tage, heute).letzter;
    const [, vor, ende] = /(?:M|L) ([\d.]+) [\d.]+ V ([\d.]+)$/.exec(d).map(Number);
    assert.equal(vor, x, d);
    const kappe = ende + 1.2, ring = 0.94;                       // halbe Linie (2,4 Punkte, rund), halber Ringstrich
    assert.ok(kappe <= y + ring && ende >= y - ring, d + " Ring " + y);
  }
});
