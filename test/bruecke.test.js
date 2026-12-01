/*
 * Mindesttag und Brücke (M4, core/straehne.js, core/bruecke.js, 1.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { straehne, tagesArt, laengsteStraehne } from "../src/core/straehne.js";
import { brueckenSchluessel, brueckenKarten, brueckenWeg, vorgezogen } from "../src/core/bruecke.js";
import { lerntagBeginn } from "../src/core/util.js";

const TAG = 86400000;
const jetzt = new Date(2026, 11, 10, 15).getTime();
const heute = lerntagBeginn(jetzt);
const abrufe = (tageZurueck, n) => Array.from({ length: n }, (_, i) =>
  ({ zeit: heute - tageZurueck * TAG + 3600e3 + i, flag: "normal" }));

test("Tagesart: voll ab 15, gehalten ab 5", () => {
  assert.equal(tagesArt(15), "voll");
  assert.equal(tagesArt(5), "gehalten");
  assert.equal(tagesArt(4), "leer");
  assert.equal(tagesArt(7, 15, 8), "leer", "Schwelle einstellbar");
});

test("ein gehaltener Tag hält die Strähne und wird mitgezählt", () => {
  const r = [...abrufe(0, 15), ...abrufe(1, 6), ...abrufe(2, 15)];
  const s = straehne(r, { jetzt });
  assert.equal(s.laenge, 3);
  assert.equal(s.gehalten, 1);
  assert.ok(s.heuteGeschafft);
  // mit Schwelle 15 wäre gestern eine Lücke (Ruhetag), die Strähne zählt dann 2
  assert.equal(straehne(r, { jetzt, mindest: 15 }).laenge, 2);
  assert.equal(laengsteStraehne(r), 3);
});

test("heute gehalten, aber nicht voll", () => {
  const s = straehne(abrufe(0, 6), { jetzt });
  assert.ok(s.heuteGehalten && !s.heuteGeschafft);
  assert.equal(s.laenge, 1);
  assert.equal(s.fehlendHeute, 9);
});

const zustand = (tage) => ({ due: heute + tage * TAG + 3600e3, state: 2, reps: 3 });

test("Brücke: ab 80 % und mindestens drei bald fällige richtige Karten", () => {
  const zustaende = { "a:td": zustand(0), "b:td": zustand(2), "c:td": zustand(3), "c:dt": zustand(1),
    "d:td": zustand(9), "e:td": { due: 0, state: 0, reps: 0 } };
  const ids = ["a", "b", "c", "d", "e"];
  const s = brueckenSchluessel({ richtigIds: ids, richtig: 8, gesamt: 10, zustaende, jetzt });
  assert.deepEqual(s, ["a:td", "b:td", "c:dt", "c:td"]);
  assert.equal(brueckenKarten(s), 3, "Karten, nicht Richtungen");
  assert.deepEqual(brueckenSchluessel({ richtigIds: ids, richtig: 7, gesamt: 10, zustaende, jetzt }), [], "unter 80 %");
  assert.deepEqual(brueckenSchluessel({ richtigIds: ["a", "b", "d"], richtig: 10, gesamt: 10, zustaende, jetzt }), [],
    "nur zwei passende Karten");
  assert.deepEqual(brueckenSchluessel({ richtigIds: ids, richtig: 10, gesamt: 10, zustaende, jetzt,
    passt: (k) => !k.startsWith("a") }), [], "was das Abrufen nicht nimmt, zählt nicht");
});

test("Weg und Vorziehen", () => {
  assert.equal(brueckenWeg(["a:td", "b:dt"]), "/abrufen/alle/bruecke/a%3Atd,b%3Adt");
  assert.ok(vorgezogen({ due: jetzt + 1000 }, jetzt));
  assert.ok(!vorgezogen({ due: jetzt - 1000 }, jetzt));
});
