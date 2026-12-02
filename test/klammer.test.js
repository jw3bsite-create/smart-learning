/*
 * Eingeklammerte Fächer bei den Punkten (Wunsch des Nutzers, 1.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { halbjahrSchnitt, gesamtSchnitt, halbjahrBedarf, klammerWirkung, abiStand, zaehltMit } from "../src/core/noten.js";

const fach = (id, punkte, extra = {}) => ({ id, halbjahr: "12.1", fach: id, endpunkte: punkte, leistungen: [], ...extra });

test("ein eingeklammertes Fach zählt in keinem Schnitt mit", () => {
  const faecher = [fach("Mathe", 12), fach("Deutsch", 10), fach("Seminarkurs", 4, { eingeklammert: true })];
  assert.equal(halbjahrSchnitt(faecher), 11);
  assert.equal(gesamtSchnitt(faecher).punkte, 11);
  assert.equal(gesamtSchnitt(faecher).leistungen, 2);
  assert.equal(halbjahrBedarf(faecher, 11).schnitt, 11);
  assert.ok(!zaehltMit(faecher[2]) && zaehltMit(faecher[0]));
});

test("die Wirkung: was das Fach mitgezählt am Schnitt änderte", () => {
  const faecher = [fach("Mathe", 12), fach("Deutsch", 10), fach("Seminarkurs", 4, { eingeklammert: true })];
  const w = klammerWirkung(faecher, faecher[2]);
  assert.equal(w.ohne, 11);
  assert.equal(w.mit, 26 / 3);
  assert.ok(w.differenz < 0);
});

test("auch das Abi rechnet ohne eingeklammerte Fächer", () => {
  const mit = abiStand([fach("Mathe", 12), fach("Seminarkurs", 2)]);
  const ohne = abiStand([fach("Mathe", 12), fach("Seminarkurs", 2, { eingeklammert: true })]);
  assert.ok(ohne.erreicht > mit.erreicht);
  assert.equal(ohne.schnitt, 12);
});
