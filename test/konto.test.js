/*
 * Zu welchem Konto die Daten eines Geräts gehören (core/konto.js, 2.12.2026).
 * Vorher gingen nach einem Kontowechsel fremde Daten ins neue Konto hinaus.
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import * as db from "../src/core/db.js";
import { erzeugeBestand } from "../src/core/bestand.js";
import { kontoLage, istPersoenlicherMerker, kontoName } from "../src/core/konto.js";

test("die Lage: passt, binden, unklar, fremd", () => {
  const a = { id: "a", email: "a@x.de" }, b = { id: "b", email: "b@x.de" };
  assert.equal(kontoLage({ gebunden: a, aktuell: a, schonAbgeglichen: true }), "passt");
  assert.equal(kontoLage({ gebunden: null, aktuell: a, schonAbgeglichen: false }), "binden", "erstes Mal: binden");
  assert.equal(kontoLage({ gebunden: null, aktuell: a, schonAbgeglichen: true }), "unklar", "Geräte von vorher: fragen");
  assert.equal(kontoLage({ gebunden: a, aktuell: b, schonAbgeglichen: true }), "fremd");
  assert.equal(kontoLage({ gebunden: a, aktuell: b, schonAbgeglichen: false }), "fremd", "auch ohne Abgleich: fremd");
  assert.equal(kontoName(a), "a@x.de");
});

test("persönliche Merker im Gerät, Gerätevorlieben nicht", () => {
  assert.ok(istPersoenlicherMerker("kk:abrufRunde"));
  assert.ok(istPersoenlicherMerker("kk:karteikarten:s123"));
  assert.ok(istPersoenlicherMerker("kk:lernen:s123"));
  assert.ok(istPersoenlicherMerker("kk:vorschlagWeg:doppelt"), "ein anderes Konto hat andere Stapel");
  assert.ok(istPersoenlicherMerker("kk:doppelte"));
  assert.ok(!istPersoenlicherMerker("kk:abrufGroesse"));
  assert.ok(!istPersoenlicherMerker("anchor:stimmen"));
});

let uhr = Date.now();
beforeEach(async () => {
  await db._zuruecksetzen();
  globalThis.indexedDB = new IDBFactory();
  uhr = Date.now();
});

test("neu beginnen: Kopie in der Sicherung, Daten leer, Einstellungen bleiben", async () => {
  const b = erzeugeBestand({ jetzt: () => uhr });
  await b.aktionen.laden();
  const s = await b.aktionen.stapelAnlegen("Romantik");
  await b.aktionen.karteAnlegen(s.id, "Novalis", "Blaue Blume");
  await b.aktionen.setzeEinstellung("akzent", "#ff0000");
  await b.aktionen.datenFuerKontowechselLeeren();
  const z = b.lesen();
  assert.equal(z.stapel.length, 0);
  assert.equal(z.karten.length, 0);
  assert.equal(z.einstellungen.akzent, "#ff0000", "Gerätevorlieben bleiben");
  const kopien = await db.sicherungen();
  const k = kopien.find((x) => x.grund === "kontowechsel");
  assert.ok(k, "eine Kopie liegt in der Sicherung");
  assert.equal(k.umfang.cards, 1);
});
