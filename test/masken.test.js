/*
 * Bildmasken statt Pinsel (core/masken.js, 3.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  rechteckAusZug, verschieben, maskeBei, bereinigen, maskenFuer, maskenSetzen, maskenOhneBild,
  maskenVerzeichnis, KLEINSTE,
} from "../src/core/masken.js";

test("Rechteck aus einem Zug: Richtung egal, geklemmt, Tipper ergeben keins", () => {
  const r = rechteckAusZug({ x: 0.8, y: 0.9 }, { x: 0.2, y: 0.1 }, "a");
  assert.deepEqual(r, { id: "a", x: 0.2, y: 0.1, b: 0.6, h: 0.8 });
  assert.deepEqual(rechteckAusZug({ x: -1, y: 0.5 }, { x: 0.5, y: 2 }, "b"), { id: "b", x: 0, y: 0.5, b: 0.5, h: 0.5 });
  assert.equal(rechteckAusZug({ x: 0.5, y: 0.5 }, { x: 0.5 + KLEINSTE / 2, y: 0.9 }), null);
});

test("Verschieben bleibt im Bild, Treffer nimmt die oberste Maske", () => {
  const m = { id: "a", x: 0.1, y: 0.1, b: 0.3, h: 0.2 };
  assert.deepEqual(verschieben(m, 0.9, -0.5), { id: "a", x: 0.7, y: 0, b: 0.3, h: 0.2 });
  const oben = { id: "b", x: 0.2, y: 0.15, b: 0.1, h: 0.1 };
  assert.equal(maskeBei([m, oben], { x: 0.25, y: 0.2 }).id, "b");
  assert.equal(maskeBei([m, oben], { x: 0.9, y: 0.9 }), null);
});

test("Bereinigen wirft Unsinn weg und kürzt, was übersteht", () => {
  const aus = bereinigen([null, { x: "a" }, { id: "k", x: 0.9, y: 0.9, b: 0.5, h: 0.5 }, { x: 0, y: 0, b: 0.001, h: 0.5 }]);
  assert.equal(aus.length, 1);
  assert.ok(Math.abs(aus[0].b - 0.1) < 1e-9 && Math.abs(aus[0].h - 0.1) < 1e-9);
  assert.deepEqual(bereinigen("kaputt"), []);
});

test("An der Karte: je Bild, leer heißt weg, neues Bild nimmt die alten Masken mit", () => {
  const m = [{ id: "a", x: 0.1, y: 0.1, b: 0.2, h: 0.2 }];
  let karte = { id: "k", termImage: "b1", defImage: "b2" };
  karte = { ...karte, ...maskenSetzen(karte, "b1", m) };
  assert.deepEqual(maskenFuer(karte, "b1"), m);
  assert.deepEqual(maskenFuer(karte, "b2"), []);
  karte = { ...karte, ...maskenSetzen(karte, "b2", m) };
  assert.deepEqual(Object.keys(karte.masken).sort(), ["b1", "b2"]);
  karte = { ...karte, ...maskenOhneBild(karte, "b1") };
  assert.deepEqual(Object.keys(karte.masken), ["b2"]);
  assert.equal(maskenOhneBild(karte, "b1"), null, "nichts zu tun");
  karte = { ...karte, ...maskenSetzen(karte, "b2", []) };
  assert.equal(karte.masken, null);
});

test("Verzeichnis: gelöschte Karten zählen nicht, Kopien teilen sich die Masken der ersten", () => {
  const m1 = [{ id: "a", x: 0, y: 0, b: 0.5, h: 0.5 }];
  const m2 = [{ id: "b", x: 0.5, y: 0.5, b: 0.5, h: 0.5 }];
  const karten = [
    { id: "x", deleted: true, masken: { weg: m1 } },
    { id: "k1", masken: { bild: m1 } },
    { id: "k2", masken: { bild: m2 } },
  ];
  const v = maskenVerzeichnis(karten);
  assert.equal(v.has("weg"), false);
  assert.deepEqual(v.get("bild"), m1);
  assert.equal(maskenVerzeichnis(karten), v, "zwischengespeichert");
  assert.equal(maskenVerzeichnis(undefined).size, 0);
});

import { maskenAntwort } from "../src/core/masken.js";

test("maskenAntwort fasst das Getippte nummeriert zusammen", () => {
  const liste = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.equal(maskenAntwort(liste, {}), "");
  assert.equal(maskenAntwort(liste, { a: " Paris ", c: "Rom" }), "1: Paris · 3: Rom");
  assert.equal(maskenAntwort([{ id: "a" }], { a: "Paris" }), "Paris");
  assert.equal(maskenAntwort(liste, { b: "  " }), "");
});

import { loesungsBild } from "../src/core/masken.js";

test("loesungsBild: eigenes Bild vor dem offenen Fragebild, ohne Masken keins", () => {
  const v = new Map([["f1", [{ id: "m", x: 0, y: 0, b: 0.5, h: 0.5 }]]]);
  assert.equal(loesungsBild({ frageBild: "f1", antwortBild: "a1" }, v), "a1");
  assert.equal(loesungsBild({ frageBild: "f1" }, v), "f1");
  assert.equal(loesungsBild({ frageBild: "f2" }, v), null);
  assert.equal(loesungsBild({}, v), null);
  assert.equal(loesungsBild(null, v), null);
});
